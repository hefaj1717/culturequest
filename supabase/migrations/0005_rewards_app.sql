-- 0005: rewards in the app (stage 7).
--
-- * organizations.address: optional, shown on the reward screen (opening hours come from the
--   reward's own availability window).
-- * rewards: students read only the columns the app needs. rejection_reason, reviewed_by and
--   created_by are no longer readable through the API by anyone (the panel in stage 9 gets them
--   through its own RPC).
-- * my_rewards(): the catalogue with the caller's state. SECURITY DEFINER because the stock left
--   depends on other students' holds, which RLS hides from the caller; it returns only reward
--   data and the caller's own state.
-- * my_redemption(): status of one own hold plus the server clock (the countdown uses it).
-- * redeem_reward_cancel(): releases an own pending hold. Safe to call again.
-- * redeem_reward_start / redeem_reward_confirm rewritten:
--   - one lock order everywhere: the student's profile row, then the reward, then the hold.
--     Start, cancel and confirm for the same student serialize on the profile row, so a
--     simultaneous cancel and confirm cannot both succeed, and there is no deadlock between them;
--   - start returns an existing active hold before any availability check (the code stays
--     reachable when the opening hours end while it is valid) and is rate limited;
--   - confirm rejects the partner's own code, and a reward that is no longer approved releases
--     the hold with its own error code. Opening hours are not checked on confirm.

-- ============================================================================================
-- Settings
-- ============================================================================================

create function private.redeem_start_max_attempts_per_minute() returns integer
language sql immutable set search_path = '' as $$ select 10 $$;

-- ============================================================================================
-- Schema
-- ============================================================================================

alter table public.organizations
  add column address text check (char_length(address) between 2 and 200);
comment on column public.organizations.address is 'Street address shown with rewards; null = not shown.';

-- Column-level read access: a table-wide SELECT grant would override column revokes.
revoke select on public.rewards from authenticated;
grant select (id, organization_id, title, description, token_cost, stock, redeem_cooldown_days,
  available_from, available_until, available_days, available_start_time, available_end_time,
  image_url, image_blurhash, status, reviewed_at, created_at, updated_at)
on public.rewards to authenticated;

-- ============================================================================================
-- Helpers
-- ============================================================================================

-- Whether the reward can be redeemed at the given local time (Europe/Warsaw wall clock).
create function private.reward_open_at(p_reward public.rewards, p_local timestamp)
returns boolean language sql immutable set search_path = '' as $$
  select (p_reward.available_from is null or p_local::date >= p_reward.available_from)
    and (p_reward.available_until is null or p_local::date <= p_reward.available_until)
    and (p_reward.available_days is null
         or extract(isodow from p_local)::smallint = any (p_reward.available_days))
    and (p_reward.available_start_time is null or p_local::time >= p_reward.available_start_time)
    and (p_reward.available_end_time is null or p_local::time <= p_reward.available_end_time);
$$;

-- Items still free: stock minus every active hold (all students). null = unlimited.
create function private.reward_stock_left(p_reward_id uuid)
returns integer language sql stable set search_path = '' as $$
  select case when r.stock is null then null else greatest(r.stock - (
      select count(*) from public.reward_redemptions h
      where h.reward_id = r.id and h.status = 'pending' and h.expires_at > now()
    ), 0)::integer end
  from public.rewards r where r.id = p_reward_id;
$$;

-- ============================================================================================
-- RPC: start (rewritten)
-- ============================================================================================

create or replace function public.redeem_reward_start(p_reward_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_reward public.rewards%rowtype;
  v_existing public.reward_redemptions%rowtype;
  v_last_confirmed timestamptz;
  v_tokens integer;
  v_held integer;
  v_code text;
  v_id uuid;
  v_expires_at timestamptz := now() + private.redemption_hold();
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;
  if not private.hit_rate_limit('redeem_start', v_uid, private.redeem_start_max_attempts_per_minute()) then
    return jsonb_build_object('success', false, 'error', 'rate_limited');
  end if;

  -- Lock order: profile, reward, hold (same in cancel and confirm).
  select p.tokens into v_tokens from public.profiles p where p.id = v_uid for update;

  select * into v_reward from public.rewards where id = p_reward_id and status = 'approved' for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'reward_unavailable');
  end if;

  -- An active hold is returned as it is, even if the opening hours ended meanwhile.
  select * into v_existing from public.reward_redemptions
  where user_id = v_uid and reward_id = v_reward.id and status = 'pending' and expires_at > now()
  for update;
  if found then
    return jsonb_build_object('success', true, 'duplicate', true, 'redemption_id', v_existing.id,
      'code', v_existing.code, 'expires_at', v_existing.expires_at, 'token_cost', v_existing.token_cost,
      'reward_title', v_reward.title, 'server_now', now());
  end if;

  if not private.reward_open_at(v_reward, (now() at time zone private.app_timezone())::timestamp) then
    return jsonb_build_object('success', false, 'error', 'reward_not_available_now');
  end if;

  update public.reward_redemptions set status = 'expired'
  where organization_id = v_reward.organization_id and status = 'pending' and expires_at <= now();

  -- Only a confirmed redemption starts the cooldown (cancelled and expired holds do not).
  select max(confirmed_at) into v_last_confirmed from public.reward_redemptions
  where user_id = v_uid and reward_id = v_reward.id and status = 'confirmed';
  if v_last_confirmed is not null
     and v_last_confirmed > now() - make_interval(days => v_reward.redeem_cooldown_days) then
    return jsonb_build_object('success', false, 'error', 'cooldown',
      'available_at', v_last_confirmed + make_interval(days => v_reward.redeem_cooldown_days));
  end if;

  if private.reward_stock_left(v_reward.id) <= 0 then
    return jsonb_build_object('success', false, 'error', 'out_of_stock');
  end if;

  select coalesce(sum(r.token_cost), 0) into v_held from public.reward_redemptions r
  where r.user_id = v_uid and r.status = 'pending' and r.expires_at > now();
  if v_tokens - v_held < v_reward.token_cost then
    return jsonb_build_object('success', false, 'error', 'insufficient_tokens',
      'tokens_available', v_tokens - v_held, 'tokens_needed', v_reward.token_cost - (v_tokens - v_held));
  end if;

  for i in 1..20 loop
    v_code := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
    begin
      insert into public.reward_redemptions (user_id, reward_id, organization_id, code, token_cost, expires_at)
      values (v_uid, v_reward.id, v_reward.organization_id, v_code, v_reward.token_cost, v_expires_at)
      returning id into v_id;
      exit;
    exception when unique_violation then
      v_id := null;
    end;
  end loop;
  if v_id is null then
    return jsonb_build_object('success', false, 'error', 'try_again');
  end if;

  return jsonb_build_object('success', true, 'duplicate', false, 'redemption_id', v_id, 'code', v_code,
    'expires_at', v_expires_at, 'token_cost', v_reward.token_cost, 'reward_title', v_reward.title,
    'tokens_available', v_tokens - v_held - v_reward.token_cost, 'server_now', now());
end;
$$;

-- ============================================================================================
-- RPC: cancel (new)
-- ============================================================================================

-- Releases the caller's own pending hold. Calling it again, or on a hold that has already
-- expired, succeeds and reports the final status; a confirmed hold cannot be cancelled.
create function public.redeem_reward_cancel(p_redemption_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_redemption public.reward_redemptions%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;

  perform 1 from public.profiles p where p.id = v_uid for update;
  select * into v_redemption from public.reward_redemptions
  where id = p_redemption_id and user_id = v_uid for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'not_found');
  end if;

  if v_redemption.status = 'confirmed' then
    return jsonb_build_object('success', false, 'error', 'already_confirmed');
  end if;
  if v_redemption.status = 'pending' then
    update public.reward_redemptions
    set status = case when expires_at <= now() then 'expired' else 'cancelled' end::public.redemption_status
    where id = v_redemption.id
    returning * into v_redemption;
  end if;
  return jsonb_build_object('success', true, 'status', v_redemption.status);
end;
$$;

-- ============================================================================================
-- RPC: confirm (rewritten)
-- ============================================================================================

create or replace function public.redeem_reward_confirm(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text := trim(p_code);
  v_candidate public.reward_redemptions%rowtype;
  v_redemption public.reward_redemptions%rowtype;
  v_reward public.rewards%rowtype;
  v_tokens integer;
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('partner') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;
  if not private.hit_rate_limit('redeem_confirm', v_uid, private.redeem_confirm_max_attempts_per_minute()) then
    return jsonb_build_object('success', false, 'error', 'rate_limited');
  end if;
  if v_code is null or v_code !~ '^[0-9]{6}$' then
    return jsonb_build_object('success', false, 'error', 'invalid_code');
  end if;

  -- Find the hold without locking it, to learn whose profile to lock first.
  select r.* into v_candidate from public.reward_redemptions r
  where r.code = v_code and r.status = 'pending' and r.expires_at > now()
    and exists (select 1 from public.organization_members m
                where m.organization_id = r.organization_id and m.user_id = v_uid);
  if not found then
    if exists (select 1 from public.reward_redemptions r
               join public.organization_members m on m.organization_id = r.organization_id and m.user_id = v_uid
               where r.code = v_code and r.status in ('pending', 'expired') and r.expires_at <= now()) then
      return jsonb_build_object('success', false, 'error', 'code_expired');
    end if;
    return jsonb_build_object('success', false, 'error', 'invalid_code');
  end if;
  if v_candidate.user_id = v_uid then
    return jsonb_build_object('success', false, 'error', 'own_code');
  end if;

  -- Lock order: profile, reward, hold. Then check the hold again: a cancel may have won.
  select p.tokens into v_tokens from public.profiles p where p.id = v_candidate.user_id for update;
  select * into v_reward from public.rewards where id = v_candidate.reward_id for update;
  select * into v_redemption from public.reward_redemptions
  where id = v_candidate.id and status = 'pending' and expires_at > now() for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'invalid_code');
  end if;

  -- Withdrawn or rejected while the code was valid: the hold is released.
  if v_reward.status <> 'approved' then
    update public.reward_redemptions set status = 'cancelled' where id = v_redemption.id;
    return jsonb_build_object('success', false, 'error', 'reward_unavailable', 'reward_title', v_reward.title);
  end if;
  if v_reward.stock is not null and v_reward.stock <= 0 then
    update public.reward_redemptions set status = 'cancelled' where id = v_redemption.id;
    return jsonb_build_object('success', false, 'error', 'out_of_stock', 'reward_title', v_reward.title);
  end if;
  if v_tokens < v_redemption.token_cost then
    return jsonb_build_object('success', false, 'error', 'insufficient_tokens');
  end if;

  update public.profiles set tokens = tokens - v_redemption.token_cost where id = v_redemption.user_id;
  insert into public.token_transactions (user_id, amount, balance_after, source_key, source_type, source_id, reason)
  values (v_redemption.user_id, -v_redemption.token_cost, v_tokens - v_redemption.token_cost,
    'redemption:' || v_redemption.id::text, 'reward', v_reward.id, 'Reward redeemed: ' || v_reward.title);
  if v_reward.stock is not null then
    update public.rewards set stock = stock - 1 where id = v_reward.id;
  end if;
  update public.reward_redemptions
  set status = 'confirmed', confirmed_at = now(), confirmed_by = v_uid
  where id = v_redemption.id;

  return jsonb_build_object('success', true, 'redemption_id', v_redemption.id,
    'reward_title', v_reward.title, 'token_cost', v_redemption.token_cost, 'confirmed_at', now());
end;
$$;

-- ============================================================================================
-- RPC: reads for the app
-- ============================================================================================

-- Approved rewards in the caller's city that have not ended, with the caller's own state.
-- Never returns codes or anything about other students beyond the stock left.
create function public.my_rewards()
returns table (
  id uuid, title text, description text, token_cost integer,
  partner_id uuid, partner_name text, partner_address text,
  image_url text, image_blurhash text,
  available_from date, available_until date, available_days smallint[],
  available_start_time time, available_end_time time,
  redeem_cooldown_days integer,
  open_now boolean, stock_left integer, cooldown_until timestamptz,
  active_redemption_id uuid, active_expires_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_local timestamp := (now() at time zone private.app_timezone())::timestamp;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  return query
  select r.id, r.title, r.description, r.token_cost,
    o.id, o.name, o.address,
    r.image_url, r.image_blurhash,
    r.available_from, r.available_until, r.available_days,
    r.available_start_time, r.available_end_time,
    r.redeem_cooldown_days,
    private.reward_open_at(r, v_local),
    private.reward_stock_left(r.id),
    (select max(c.confirmed_at) + make_interval(days => r.redeem_cooldown_days)
     from public.reward_redemptions c
     where c.user_id = v_uid and c.reward_id = r.id and c.status = 'confirmed'
     having max(c.confirmed_at) + make_interval(days => r.redeem_cooldown_days) > now()),
    h.id, h.expires_at
  from public.rewards r
  join public.organizations o on o.id = r.organization_id
  left join public.reward_redemptions h
    on h.reward_id = r.id and h.user_id = v_uid and h.status = 'pending' and h.expires_at > now()
  where r.status = 'approved'
    and o.city_id = (select p.city_id from public.profiles p where p.id = v_uid)
    and (r.available_until is null or r.available_until >= v_local::date)
  order by r.token_cost, r.title;
end;
$$;

-- One own hold. status is the effective one: a pending hold past expires_at reads 'expired'.
-- server_now lets the app count down on the server clock. Never returns the code.
-- SECURITY DEFINER so a reward withdrawn meanwhile still has its title (RLS would hide it).
create function public.my_redemption(p_redemption_id uuid)
returns table (
  id uuid, reward_id uuid, reward_title text, status public.redemption_status,
  token_cost integer, expires_at timestamptz, confirmed_at timestamptz, server_now timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  return query
  select h.id, h.reward_id, r.title,
    case when h.status = 'pending' and h.expires_at <= now() then 'expired'
         else h.status end::public.redemption_status,
    h.token_cost, h.expires_at, h.confirmed_at, now()
  from public.reward_redemptions h
  join public.rewards r on r.id = h.reward_id
  where h.id = p_redemption_id and h.user_id = auth.uid();
end;
$$;

-- ============================================================================================
-- Privileges
-- ============================================================================================

revoke all on function
  private.redeem_start_max_attempts_per_minute(),
  private.reward_open_at(public.rewards, timestamp),
  private.reward_stock_left(uuid),
  public.redeem_reward_cancel(uuid),
  public.my_rewards(),
  public.my_redemption(uuid)
from public, anon, authenticated;

grant execute on function
  public.redeem_reward_cancel(uuid),
  public.my_rewards(),
  public.my_redemption(uuid)
to authenticated;

grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;
