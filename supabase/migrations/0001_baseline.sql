-- CultureQuest baseline schema.
--
-- Consolidates the useful parts of the 61 legacy migrations (culture-connect, see
-- docs/legacy/culture-connect-schema.sql) into a clean start, with the stage 2 changes:
-- organizations, tokens instead of QC, rotating HMAC check-in QR codes (events and venues),
-- reward redemption with a token hold and a 5-minute code confirmed by the partner.
--
-- Security rules (CLAUDE.md):
--   * the phone is not trusted: xp, tokens, check-ins, redemptions change only inside
--     SECURITY DEFINER functions below; clients call RPCs,
--   * every SECURITY DEFINER function: SET search_path = '', fully qualified names,
--     auth.uid() and role checked first, EXECUTE revoked from public and anon,
--   * RLS on every table, deny by default; anon gets no table privileges at all,
--   * roles come from public.user_roles, never from user_metadata.
--
-- Trigger functions run without a caller-facing API (EXECUTE revoked from everyone), so they
-- check the acting role (current_user / auth.uid()) where it matters instead of rejecting.

-- ============================================================================================
-- Schemas and extensions
-- ============================================================================================

create extension if not exists pgcrypto with schema extensions;

-- Internal helpers. Not exposed through the Data API (config.toml exposes public only).
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- ============================================================================================
-- Constants: change product rules here, in one place.
-- ============================================================================================

create function private.qr_window_seconds() returns integer
language sql immutable set search_path = '' as $$ select 30 $$;
comment on function private.qr_window_seconds() is
  'Rotating QR window. A payload is accepted in its own window and the next one (current + previous).';

create function private.checkin_max_attempts_per_minute() returns integer
language sql immutable set search_path = '' as $$ select 10 $$;

create function private.checkin_max_distance_m() returns integer
language sql immutable set search_path = '' as $$ select 150 $$;

create function private.checkin_max_accuracy_m() returns integer
language sql immutable set search_path = '' as $$ select 100 $$;

create function private.event_checkin_margin() returns interval
language sql immutable set search_path = '' as $$ select interval '30 minutes' $$;

create function private.venue_checkin_xp() returns integer
language sql immutable set search_path = '' as $$ select 10 $$;

create function private.redemption_hold() returns interval
language sql immutable set search_path = '' as $$ select interval '5 minutes' $$;

create function private.redeem_confirm_max_attempts_per_minute() returns integer
language sql immutable set search_path = '' as $$ select 20 $$;

create function private.places_search_max_per_minute() returns integer
language sql immutable set search_path = '' as $$ select 30 $$;

create function private.ranking_min_active_students() returns integer
language sql immutable set search_path = '' as $$ select 5 $$;

create function private.app_timezone() returns text
language sql immutable set search_path = '' as $$ select 'Europe/Warsaw' $$;

create function private.level_thresholds() returns integer[]
language sql immutable set search_path = '' as $$ select array[0, 100, 300, 700, 1500] $$;
comment on function private.level_thresholds() is 'XP at which levels 1..5 start.';

-- ============================================================================================
-- Types
-- ============================================================================================

create type public.app_role as enum ('student', 'organizer', 'partner', 'admin');
create type public.organization_kind as enum ('institution', 'partner');
create type public.content_status as enum ('draft', 'pending', 'approved', 'rejected');
create type public.event_category as enum ('music', 'theatre', 'exhibition', 'film', 'walk', 'workshop');
create type public.rsvp_status as enum ('interested', 'going');
create type public.membership_status as enum ('pending', 'verified', 'rejected');
create type public.redemption_status as enum ('pending', 'confirmed', 'expired', 'cancelled');
create type public.notification_type as enum ('followed_organization_event');

-- ============================================================================================
-- Tables
-- ============================================================================================

create table public.cities (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  timezone text not null default 'Europe/Warsaw',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.universities (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  city_id text not null references public.cities (id),
  name text not null,
  short_name text not null,
  created_at timestamptz not null default now()
);
create index universities_city_id_idx on public.universities (city_id);

create table public.university_email_domains (
  id uuid primary key default gen_random_uuid(),
  university_id text not null references public.universities (id) on delete cascade,
  domain text not null unique check (domain = lower(domain) and domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  created_at timestamptz not null default now()
);
create index university_email_domains_university_id_idx on public.university_email_domains (university_id);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text check (char_length(first_name) <= 50),
  last_name text check (char_length(last_name) <= 50),
  avatar_url text check (char_length(avatar_url) <= 500),
  city_id text not null default 'lublin' references public.cities (id),
  locale text not null default 'pl' check (locale in ('pl', 'en')),
  xp integer not null default 0 check (xp >= 0),
  tokens integer not null default 0 check (tokens >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_city_id_idx on public.profiles (city_id);
comment on column public.profiles.xp is 'Level and ranking. Never decreases. Changed only by private.award().';
comment on column public.profiles.tokens is 'Spent on rewards. Changed only by private.award() and redeem_reward_confirm().';

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table public.user_university_memberships (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  university_id text not null references public.universities (id),
  student_email text not null check (student_email = lower(student_email)),
  status public.membership_status not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_university_memberships_university_idx
  on public.user_university_memberships (university_id) where status = 'verified';

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  kind public.organization_kind not null,
  city_id text not null references public.cities (id),
  name text not null check (char_length(name) between 2 and 120),
  description text check (char_length(description) <= 2000),
  website_url text check (char_length(website_url) <= 300),
  logo_url text check (char_length(logo_url) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index organizations_city_id_idx on public.organizations (city_id);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_id_idx on public.organization_members (user_id);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  city_id text not null references public.cities (id),
  organization_id uuid references public.organizations (id) on delete set null,
  name text not null check (char_length(name) between 2 and 120),
  short_name text not null check (char_length(short_name) between 2 and 24),
  address text check (char_length(address) <= 200),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  image_url text,
  image_blurhash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index venues_city_id_idx on public.venues (city_id);
create index venues_organization_id_idx on public.venues (organization_id);
comment on column public.venues.organization_id is 'Organization that displays the venue QR code (null: admin only).';
comment on column public.venues.short_name is 'Fits inside a passport stamp: "CSK", "Teatr NN".';

-- Secrets never leave the server: no grants, RLS without policies.
create table public.venue_secrets (
  venue_id uuid primary key references public.venues (id) on delete cascade,
  secret bytea not null default extensions.gen_random_bytes(32),
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  venue_id uuid not null references public.venues (id),
  title text not null check (char_length(title) between 2 and 140),
  description text check (char_length(description) <= 5000),
  category public.event_category not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_free boolean not null default true,
  price_pln numeric(8, 2) check (price_pln >= 0),
  languages text[] not null default '{}',
  xp_reward integer not null default 50 check (xp_reward between 0 and 500),
  token_reward integer not null default 5 check (token_reward between 0 and 100),
  image_url text,
  image_blurhash text,
  going_count integer not null default 0 check (going_count >= 0),
  interested_count integer not null default 0 check (interested_count >= 0),
  status public.content_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (is_free or price_pln is not null)
);
create index events_starts_at_approved_idx on public.events (starts_at) where status = 'approved';
create index events_organization_id_idx on public.events (organization_id);
create index events_venue_id_idx on public.events (venue_id);
create index events_reviewed_by_idx on public.events (reviewed_by);
create index events_created_by_idx on public.events (created_by);

create table public.event_secrets (
  event_id uuid primary key references public.events (id) on delete cascade,
  secret bytea not null default extensions.gen_random_bytes(32),
  created_at timestamptz not null default now()
);

create table public.event_rsvps (
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  status public.rsvp_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create index event_rsvps_event_id_idx on public.event_rsvps (event_id);

-- A check-in at an event (event_id set) or at a venue without an event (event_id null).
-- Distance and accuracy are stored, raw coordinates never are.
create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  venue_id uuid not null references public.venues (id) on delete cascade,
  distance_m integer not null check (distance_m >= 0),
  accuracy_m integer not null check (accuracy_m >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  tokens_earned integer not null default 0 check (tokens_earned >= 0),
  created_at timestamptz not null default now()
);
create unique index check_ins_user_event_key on public.check_ins (user_id, event_id)
  where event_id is not null;
create unique index check_ins_user_venue_key on public.check_ins (user_id, venue_id)
  where event_id is null;
create index check_ins_venue_id_idx on public.check_ins (venue_id);
create index check_ins_event_id_idx on public.check_ins (event_id);

-- Every check-in call, successful or not. Used for the per-minute limit and abuse review.
create table public.check_in_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  target_kind text not null check (target_kind in ('event', 'venue')),
  target_id uuid,
  result text not null,
  created_at timestamptz not null default now()
);
create index check_in_attempts_user_created_idx on public.check_in_attempts (user_id, created_at desc);

-- Fixed one-minute buckets for other rate limits (reward confirmation, places search).
create table public.rate_limits (
  bucket text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, user_id, window_start)
);
create index rate_limits_user_id_idx on public.rate_limits (user_id);

create table public.quests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id),
  city_id text not null references public.cities (id),
  title text not null check (char_length(title) between 2 and 140),
  description text check (char_length(description) <= 5000),
  duration_minutes integer not null default 60 check (duration_minutes between 5 and 1440),
  xp_reward integer not null default 100 check (xp_reward between 0 and 2000),
  token_reward integer not null default 10 check (token_reward between 0 and 200),
  image_url text,
  image_blurhash text,
  available_from timestamptz,
  available_until timestamptz,
  status public.content_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (available_until is null or available_from is null or available_until > available_from)
);
create index quests_organization_id_idx on public.quests (organization_id);
create index quests_city_id_idx on public.quests (city_id);
create index quests_reviewed_by_idx on public.quests (reviewed_by);
create index quests_created_by_idx on public.quests (created_by);

-- Stops are venues, in a suggested order. Order is not enforced (kept simple on purpose).
create table public.quest_stops (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.quests (id) on delete cascade,
  venue_id uuid not null references public.venues (id),
  position integer not null check (position > 0),
  description text check (char_length(description) <= 1000),
  created_at timestamptz not null default now(),
  unique (quest_id, position),
  unique (quest_id, venue_id)
);
create index quest_stops_venue_id_idx on public.quest_stops (venue_id);

create table public.quest_stop_completions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  quest_stop_id uuid not null references public.quest_stops (id) on delete cascade,
  check_in_id uuid references public.check_ins (id) on delete set null,
  completed_at timestamptz not null default now(),
  primary key (user_id, quest_stop_id)
);
create index quest_stop_completions_stop_idx on public.quest_stop_completions (quest_stop_id);
create index quest_stop_completions_check_in_idx on public.quest_stop_completions (check_in_id);

create table public.quest_completions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  quest_id uuid not null references public.quests (id) on delete cascade,
  xp_earned integer not null default 0,
  tokens_earned integer not null default 0,
  completed_at timestamptz not null default now(),
  primary key (user_id, quest_id)
);
create index quest_completions_quest_id_idx on public.quest_completions (quest_id);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  title text not null check (char_length(title) between 2 and 140),
  description text check (char_length(description) <= 2000),
  token_cost integer not null check (token_cost between 1 and 10000),
  stock integer check (stock >= 0),
  redeem_cooldown_days integer not null default 7 check (redeem_cooldown_days between 0 and 365),
  available_from date,
  available_until date,
  available_days smallint[] check (available_days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  available_start_time time,
  available_end_time time,
  image_url text,
  image_blurhash text,
  status public.content_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (available_until is null or available_from is null or available_until >= available_from)
);
create index rewards_organization_id_idx on public.rewards (organization_id);
create index rewards_reviewed_by_idx on public.rewards (reviewed_by);
create index rewards_created_by_idx on public.rewards (created_by);
comment on column public.rewards.stock is 'Items left; null = unlimited. Decremented on confirmation.';
comment on column public.rewards.redeem_cooldown_days is
  'Days after the last confirmed redemption before the same user may redeem again. Admin only.';
comment on column public.rewards.available_days is 'ISO weekdays (1 = Monday), Europe/Warsaw.';

create table public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reward_id uuid not null references public.rewards (id) on delete cascade,
  organization_id uuid not null references public.organizations (id),
  code text not null check (code ~ '^[0-9]{6}$'),
  token_cost integer not null check (token_cost > 0),
  status public.redemption_status not null default 'pending',
  expires_at timestamptz not null,
  confirmed_at timestamptz,
  confirmed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
-- A code identifies one active hold within the partner organization.
create unique index reward_redemptions_active_code_key
  on public.reward_redemptions (organization_id, code) where status = 'pending';
create index reward_redemptions_user_reward_idx on public.reward_redemptions (user_id, reward_id, status);
create index reward_redemptions_reward_idx on public.reward_redemptions (reward_id, status);
create index reward_redemptions_confirmed_by_idx on public.reward_redemptions (confirmed_by);

create table public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  balance_after integer not null check (balance_after >= 0),
  source_key text not null,
  source_type text not null check (source_type in ('event', 'venue', 'quest', 'admin')),
  source_id uuid,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (user_id, source_key)
);
create index xp_transactions_created_at_idx on public.xp_transactions (created_at);

create table public.token_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount <> 0),
  balance_after integer not null check (balance_after >= 0),
  source_key text not null,
  source_type text not null check (source_type in ('event', 'venue', 'quest', 'reward', 'admin')),
  source_id uuid,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (user_id, source_key)
);

create table public.organization_follows (
  user_id uuid not null references public.profiles (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, organization_id)
);
create index organization_follows_organization_id_idx on public.organization_follows (organization_id);

-- Text is rendered by the app from type + payload (translations live in packages/i18n).
create table public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  event_id uuid references public.events (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index user_notifications_event_type_key
  on public.user_notifications (user_id, event_id, type) where event_id is not null;
create index user_notifications_user_created_idx on public.user_notifications (user_id, created_at desc);
create index user_notifications_event_id_idx on public.user_notifications (event_id);
create index user_notifications_organization_id_idx on public.user_notifications (organization_id);

-- Who changed roles, memberships and moderation status.
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  table_name text not null,
  row_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_at_idx on public.audit_log (created_at desc);

-- Reference data needed by column defaults (profiles.city_id).
insert into public.cities (id, name, country_code, timezone) values
  ('lublin', 'Lublin', 'PL', 'Europe/Warsaw'),
  ('leuven', 'Leuven', 'BE', 'Europe/Brussels');

-- ============================================================================================
-- Role helpers (used by RLS policies, so authenticated may execute them).
-- They only ever answer for auth.uid(), never for an arbitrary user id.
-- ============================================================================================

create function private.has_role(p_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = p_role
  );
$$;

create function private.is_org_member(p_organization_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.organization_members m
    where m.organization_id = p_organization_id and m.user_id = auth.uid()
  );
$$;

create function private.try_uuid(p_value text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return p_value::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

-- Storage paths for organization content: {organization_id}/...
create function private.can_manage_org_path(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  if auth.uid() is null then
    return false;
  end if;
  v_org := private.try_uuid((storage.foldername(p_name))[1]);
  return v_org is not null and (private.is_org_member(v_org) or private.has_role('admin'));
end;
$$;

create function private.level_for_xp(p_xp integer)
returns table (level integer, level_xp_start integer, next_level_xp integer)
language sql immutable set search_path = '' as $$
  with t as (select private.level_thresholds() as th),
  l as (
    select greatest(1, (select count(*) from unnest(t.th) x where x <= greatest(p_xp, 0)))::integer as lvl, t.th
    from t
  )
  select l.lvl, l.th[l.lvl], l.th[l.lvl + 1] from l;
$$;

-- ============================================================================================
-- Internal logic (callable only from the SECURITY DEFINER functions below).
-- ============================================================================================

create function private.haversine_m(lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision) returns double precision
language sql immutable set search_path = '' as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

create function private.qr_window(p_at timestamptz) returns bigint
language sql immutable set search_path = '' as $$
  select floor(extract(epoch from p_at) / private.qr_window_seconds())::bigint;
$$;

-- Payload: cq1.<kind e|v>.<id>.<window>.<first 32 hex chars of HMAC-SHA256>
create function private.qr_payload(p_kind text, p_id uuid, p_window bigint, p_secret bytea)
returns text language sql immutable set search_path = '' as $$
  select 'cq1.' || p_kind || '.' || p_id::text || '.' || p_window::text || '.'
    || left(encode(extensions.hmac(
         convert_to(p_kind || ':' || p_id::text || ':' || p_window::text, 'UTF8'), p_secret, 'sha256'
       ), 'hex'), 32);
$$;

-- 'ok' | 'invalid_qr' | 'qr_expired'. Accepts the current and the previous window.
create function private.qr_check(p_kind text, p_id uuid, p_payload text, p_secret bytea)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_parts text[];
  v_window bigint;
  v_current bigint := private.qr_window(now());
begin
  if p_payload is null or p_secret is null or char_length(p_payload) > 200 then
    return 'invalid_qr';
  end if;
  v_parts := string_to_array(trim(p_payload), '.');
  if coalesce(array_length(v_parts, 1), 0) <> 5 or v_parts[1] <> 'cq1' or v_parts[2] <> p_kind
     or v_parts[3] <> p_id::text or v_parts[4] !~ '^[0-9]{1,12}$' then
    return 'invalid_qr';
  end if;
  v_window := v_parts[4]::bigint;
  if private.qr_payload(p_kind, p_id, v_window, p_secret) <> trim(p_payload) then
    return 'invalid_qr';
  end if;
  if v_window in (v_current, v_current - 1) then
    return 'ok';
  elsif v_window < v_current - 1 then
    return 'qr_expired';
  end if;
  return 'invalid_qr';
end;
$$;

-- true = allowed. Counts one hit in the current one-minute bucket.
create function private.hit_rate_limit(p_bucket text, p_user_id uuid, p_max integer)
returns boolean language plpgsql set search_path = '' as $$
declare
  v_hits integer;
begin
  insert into public.rate_limits as r (bucket, user_id, window_start, hits)
  values (p_bucket, p_user_id, date_trunc('minute', now()), 1)
  on conflict (bucket, user_id, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  return v_hits <= p_max;
end;
$$;

-- Grants xp and tokens once per (user, source_key). xp never decreases.
create function private.award(p_user_id uuid, p_xp integer, p_tokens integer, p_source_key text,
  p_source_type text, p_source_id uuid, p_reason text)
returns void language plpgsql set search_path = '' as $$
declare
  v_id uuid;
begin
  perform 1 from public.profiles where id = p_user_id for update;
  if p_xp > 0 then
    insert into public.xp_transactions (user_id, amount, balance_after, source_key, source_type, source_id, reason)
    select p_user_id, p_xp, p.xp + p_xp, p_source_key, p_source_type, p_source_id, p_reason
    from public.profiles p where p.id = p_user_id
    on conflict (user_id, source_key) do nothing
    returning id into v_id;
    if v_id is not null then
      update public.profiles set xp = xp + p_xp where id = p_user_id;
    end if;
  end if;
  v_id := null;
  if p_tokens > 0 then
    insert into public.token_transactions (user_id, amount, balance_after, source_key, source_type, source_id, reason)
    select p_user_id, p_tokens, p.tokens + p_tokens, p_source_key, p_source_type, p_source_id, p_reason
    from public.profiles p where p.id = p_user_id
    on conflict (user_id, source_key) do nothing
    returning id into v_id;
    if v_id is not null then
      update public.profiles set tokens = tokens + p_tokens where id = p_user_id;
    end if;
  end if;
end;
$$;

-- A check-in at a venue completes the matching stop of every active quest; the last stop
-- completes the quest and awards its xp and tokens. Returns the quests completed now.
create function private.progress_quests(p_user_id uuid, p_venue_id uuid, p_check_in_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_quest record;
  v_done jsonb := '[]'::jsonb;
  v_inserted boolean;
begin
  for v_quest in
    select q.id, q.title, q.xp_reward, q.token_reward, s.id as stop_id
    from public.quest_stops s
    join public.quests q on q.id = s.quest_id
    where s.venue_id = p_venue_id
      and q.status = 'approved'
      and (q.available_from is null or q.available_from <= now())
      and (q.available_until is null or q.available_until > now())
      and not exists (
        select 1 from public.quest_completions c where c.user_id = p_user_id and c.quest_id = q.id
      )
  loop
    insert into public.quest_stop_completions (user_id, quest_stop_id, check_in_id)
    values (p_user_id, v_quest.stop_id, p_check_in_id)
    on conflict do nothing;

    v_inserted := false;
    if (select count(*) from public.quest_stops s where s.quest_id = v_quest.id)
       = (select count(*) from public.quest_stop_completions c
          join public.quest_stops s on s.id = c.quest_stop_id
          where s.quest_id = v_quest.id and c.user_id = p_user_id) then
      insert into public.quest_completions (user_id, quest_id, xp_earned, tokens_earned)
      values (p_user_id, v_quest.id, v_quest.xp_reward, v_quest.token_reward)
      on conflict do nothing
      returning true into v_inserted;
      if v_inserted then
        perform private.award(p_user_id, v_quest.xp_reward, v_quest.token_reward,
          'quest:' || v_quest.id::text, 'quest', v_quest.id, 'Quest completed: ' || v_quest.title);
        v_done := v_done || jsonb_build_object('quest_id', v_quest.id, 'title', v_quest.title,
          'xp_earned', v_quest.xp_reward, 'tokens_earned', v_quest.token_reward);
      end if;
    end if;
  end loop;
  return v_done;
end;
$$;

create function private.check_in_fail(p_user_id uuid, p_kind text, p_target uuid, p_error text,
  p_extra jsonb default '{}'::jsonb)
returns jsonb language plpgsql set search_path = '' as $$
begin
  insert into public.check_in_attempts (user_id, target_kind, target_id, result)
  values (p_user_id, p_kind, p_target, p_error);
  return jsonb_build_object('success', false, 'error', p_error) || p_extra;
end;
$$;

-- Checks shared by event and venue check-ins. Returns null when the caller may proceed,
-- otherwise the error code. Logs nothing (the caller logs through check_in_fail).
create function private.check_in_precheck(p_user_id uuid, p_lat double precision,
  p_lng double precision, p_accuracy double precision)
returns text language plpgsql stable set search_path = '' as $$
begin
  if (select count(*) from public.check_in_attempts a
      where a.user_id = p_user_id and a.created_at > now() - interval '1 minute')
     >= private.checkin_max_attempts_per_minute() then
    return 'rate_limited';
  end if;
  if p_lat is null or p_lng is null or p_accuracy is null
     or p_lat not between -90 and 90 or p_lng not between -180 and 180 or p_accuracy < 0 then
    return 'invalid_location';
  end if;
  return null;
end;
$$;

-- ============================================================================================
-- Trigger functions
-- ============================================================================================

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Every new account gets a profile and the student role. Names only from metadata; roles,
-- universities and organizations never.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, first_name, last_name, locale)
  values (
    new.id,
    nullif(left(trim(v_meta ->> 'first_name'), 50), ''),
    nullif(left(trim(v_meta ->> 'last_name'), 50), ''),
    case when v_meta ->> 'locale' in ('pl', 'en') then v_meta ->> 'locale' else 'pl' end
  )
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'student')
  on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Organizers and partners edit their own content through the API; any such change goes back
-- to review, and the values that cost the city money (xp, tokens, cooldown) stay server-owned.
-- Changes made inside SECURITY DEFINER functions (current_user is the owner) and by admins
-- pass through.
create function private.enforce_content_review() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_is_admin boolean := private.has_role('admin');
begin
  if current_user <> 'authenticated' then
    return new;
  end if;

  if v_is_admin then
    if tg_op = 'UPDATE' and new.status is distinct from old.status
       and new.status in ('approved', 'rejected') then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := case when new.status = 'draft' then 'draft' else 'pending' end::public.content_status;
    new.created_by := auth.uid();
    if tg_table_name = 'events' then
      new.xp_reward := 50;
      new.token_reward := 5;
      new.going_count := 0;
      new.interested_count := 0;
    elsif tg_table_name = 'quests' then
      new.xp_reward := 100;
      new.token_reward := 10;
    elsif tg_table_name = 'rewards' then
      new.redeem_cooldown_days := 7;
    end if;
  else
    new.status := case when old.status = 'draft' and new.status = 'draft' then 'draft'
                       else 'pending' end::public.content_status;
    new.organization_id := old.organization_id;
    new.created_by := old.created_by;
    if tg_table_name = 'events' then
      new.xp_reward := old.xp_reward;
      new.token_reward := old.token_reward;
      new.going_count := old.going_count;
      new.interested_count := old.interested_count;
    elsif tg_table_name = 'quests' then
      new.xp_reward := old.xp_reward;
      new.token_reward := old.token_reward;
    elsif tg_table_name = 'rewards' then
      new.redeem_cooldown_days := old.redeem_cooldown_days;
    end if;
  end if;
  new.rejection_reason := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  return new;
end;
$$;

create function private.create_event_secret() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.event_secrets (event_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create function private.create_venue_secret() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.venue_secrets (venue_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create function private.refresh_rsvp_counts() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_event_id uuid := coalesce(new.event_id, old.event_id);
begin
  update public.events e set
    going_count = (select count(*) from public.event_rsvps r where r.event_id = v_event_id and r.status = 'going'),
    interested_count = (select count(*) from public.event_rsvps r where r.event_id = v_event_id and r.status = 'interested')
  where e.id = v_event_id;
  return null;
end;
$$;

create function private.notify_followers_of_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    insert into public.user_notifications (user_id, type, event_id, organization_id, payload)
    select f.user_id, 'followed_organization_event', new.id, new.organization_id,
      jsonb_build_object('event_title', new.title, 'starts_at', new.starts_at)
    from public.organization_follows f
    where f.organization_id = new.organization_id
    on conflict do nothing;
  end if;
  return null;
end;
$$;

create function private.write_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb;
  v_new jsonb;
begin
  if tg_op <> 'INSERT' then
    v_old := to_jsonb(old);
  end if;
  if tg_op <> 'DELETE' then
    v_new := to_jsonb(new);
  end if;
  -- Moderated content: keep only the status change, not the whole row.
  if tg_table_name in ('events', 'quests', 'rewards') then
    v_old := jsonb_build_object('status', v_old -> 'status');
    v_new := jsonb_build_object('status', v_new -> 'status', 'rejection_reason', v_new -> 'rejection_reason');
  end if;
  insert into public.audit_log (actor_id, action, table_name, row_id, old_data, new_data)
  values (
    auth.uid(), lower(tg_op), tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'user_id', v_old ->> 'user_id'),
    v_old, v_new
  );
  return null;
end;
$$;

-- updated_at
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger memberships_set_updated_at before update on public.user_university_memberships
  for each row execute function private.set_updated_at();
create trigger organizations_set_updated_at before update on public.organizations
  for each row execute function private.set_updated_at();
create trigger venues_set_updated_at before update on public.venues
  for each row execute function private.set_updated_at();
create trigger events_set_updated_at before update on public.events
  for each row execute function private.set_updated_at();
create trigger event_rsvps_set_updated_at before update on public.event_rsvps
  for each row execute function private.set_updated_at();
create trigger quests_set_updated_at before update on public.quests
  for each row execute function private.set_updated_at();
create trigger rewards_set_updated_at before update on public.rewards
  for each row execute function private.set_updated_at();

-- moderation
create trigger events_enforce_review before insert or update on public.events
  for each row execute function private.enforce_content_review();
create trigger quests_enforce_review before insert or update on public.quests
  for each row execute function private.enforce_content_review();
create trigger rewards_enforce_review before insert or update on public.rewards
  for each row execute function private.enforce_content_review();

-- secrets
create trigger events_create_secret after insert on public.events
  for each row execute function private.create_event_secret();
create trigger venues_create_secret after insert on public.venues
  for each row execute function private.create_venue_secret();

-- counters and notifications
create trigger event_rsvps_refresh_counts after insert or update or delete on public.event_rsvps
  for each row execute function private.refresh_rsvp_counts();
create trigger events_notify_followers after insert or update of status on public.events
  for each row execute function private.notify_followers_of_event();

-- audit
create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function private.write_audit();
create trigger organization_members_audit after insert or update or delete on public.organization_members
  for each row execute function private.write_audit();
create trigger memberships_audit after update of status on public.user_university_memberships
  for each row execute function private.write_audit();
create trigger events_audit_status after update of status on public.events
  for each row when (old.status is distinct from new.status) execute function private.write_audit();
create trigger quests_audit_status after update of status on public.quests
  for each row when (old.status is distinct from new.status) execute function private.write_audit();
create trigger rewards_audit_status after update of status on public.rewards
  for each row when (old.status is distinct from new.status) execute function private.write_audit();

-- ============================================================================================
-- RPC: check-in
-- ============================================================================================

create function public.check_in(p_event_id uuid, p_qr_payload text, p_lat double precision,
  p_lng double precision, p_accuracy double precision)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_event public.events%rowtype;
  v_venue public.venues%rowtype;
  v_error text;
  v_distance double precision;
  v_check_in_id uuid;
  v_quests jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;

  v_error := private.check_in_precheck(v_uid, p_lat, p_lng, p_accuracy);
  if v_error is not null then
    return private.check_in_fail(v_uid, 'event', p_event_id, v_error);
  end if;

  select * into v_event from public.events where id = p_event_id and status = 'approved';
  if not found then
    return private.check_in_fail(v_uid, 'event', p_event_id, 'event_unavailable');
  end if;

  v_error := private.qr_check('e', v_event.id, p_qr_payload,
    (select s.secret from public.event_secrets s where s.event_id = v_event.id));
  if v_error <> 'ok' then
    return private.check_in_fail(v_uid, 'event', p_event_id, v_error);
  end if;

  if now() < v_event.starts_at - private.event_checkin_margin() then
    return private.check_in_fail(v_uid, 'event', p_event_id, 'event_not_started',
      jsonb_build_object('opens_at', v_event.starts_at - private.event_checkin_margin()));
  end if;
  if now() > v_event.ends_at + private.event_checkin_margin() then
    return private.check_in_fail(v_uid, 'event', p_event_id, 'event_finished');
  end if;

  if p_accuracy > private.checkin_max_accuracy_m() then
    return private.check_in_fail(v_uid, 'event', p_event_id, 'low_accuracy',
      jsonb_build_object('accuracy_m', round(p_accuracy)));
  end if;

  select * into v_venue from public.venues where id = v_event.venue_id;
  v_distance := private.haversine_m(p_lat, p_lng, v_venue.latitude, v_venue.longitude);
  if v_distance > private.checkin_max_distance_m() then
    return private.check_in_fail(v_uid, 'event', p_event_id, 'too_far',
      jsonb_build_object('distance_m', round(v_distance)));
  end if;

  insert into public.check_ins (user_id, event_id, venue_id, distance_m, accuracy_m, xp_earned, tokens_earned)
  values (v_uid, v_event.id, v_venue.id, round(v_distance), round(p_accuracy),
    v_event.xp_reward, v_event.token_reward)
  on conflict do nothing
  returning id into v_check_in_id;
  if v_check_in_id is null then
    return private.check_in_fail(v_uid, 'event', p_event_id, 'already_checked_in');
  end if;

  insert into public.check_in_attempts (user_id, target_kind, target_id, result)
  values (v_uid, 'event', p_event_id, 'ok');

  perform private.award(v_uid, v_event.xp_reward, v_event.token_reward, 'event:' || v_event.id::text,
    'event', v_event.id, 'Event check-in: ' || v_event.title);
  v_quests := private.progress_quests(v_uid, v_venue.id, v_check_in_id);

  return (
    select jsonb_build_object(
      'success', true,
      'check_in_id', v_check_in_id,
      'xp_earned', v_event.xp_reward,
      'tokens_earned', v_event.token_reward,
      'distance_m', round(v_distance),
      'completed_quests', v_quests,
      'total_xp', p.xp,
      'tokens', p.tokens
    )
    from public.profiles p where p.id = v_uid
  );
end;
$$;

-- Venue without an event (e.g. a monument on a quest trail): same checks except the event
-- time window. One check-in per user and venue.
create function public.check_in_venue(p_venue_id uuid, p_qr_payload text, p_lat double precision,
  p_lng double precision, p_accuracy double precision)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_venue public.venues%rowtype;
  v_error text;
  v_distance double precision;
  v_check_in_id uuid;
  v_quests jsonb;
  v_xp integer := private.venue_checkin_xp();
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;

  v_error := private.check_in_precheck(v_uid, p_lat, p_lng, p_accuracy);
  if v_error is not null then
    return private.check_in_fail(v_uid, 'venue', p_venue_id, v_error);
  end if;

  select * into v_venue from public.venues where id = p_venue_id;
  if not found then
    return private.check_in_fail(v_uid, 'venue', p_venue_id, 'venue_unavailable');
  end if;

  v_error := private.qr_check('v', v_venue.id, p_qr_payload,
    (select s.secret from public.venue_secrets s where s.venue_id = v_venue.id));
  if v_error <> 'ok' then
    return private.check_in_fail(v_uid, 'venue', p_venue_id, v_error);
  end if;

  if p_accuracy > private.checkin_max_accuracy_m() then
    return private.check_in_fail(v_uid, 'venue', p_venue_id, 'low_accuracy',
      jsonb_build_object('accuracy_m', round(p_accuracy)));
  end if;

  v_distance := private.haversine_m(p_lat, p_lng, v_venue.latitude, v_venue.longitude);
  if v_distance > private.checkin_max_distance_m() then
    return private.check_in_fail(v_uid, 'venue', p_venue_id, 'too_far',
      jsonb_build_object('distance_m', round(v_distance)));
  end if;

  insert into public.check_ins (user_id, event_id, venue_id, distance_m, accuracy_m, xp_earned, tokens_earned)
  values (v_uid, null, v_venue.id, round(v_distance), round(p_accuracy), v_xp, 0)
  on conflict do nothing
  returning id into v_check_in_id;
  if v_check_in_id is null then
    return private.check_in_fail(v_uid, 'venue', p_venue_id, 'already_checked_in');
  end if;

  insert into public.check_in_attempts (user_id, target_kind, target_id, result)
  values (v_uid, 'venue', p_venue_id, 'ok');

  perform private.award(v_uid, v_xp, 0, 'venue:' || v_venue.id::text, 'venue', v_venue.id,
    'Venue check-in: ' || v_venue.name);
  v_quests := private.progress_quests(v_uid, v_venue.id, v_check_in_id);

  return (
    select jsonb_build_object(
      'success', true,
      'check_in_id', v_check_in_id,
      'xp_earned', v_xp,
      'tokens_earned', 0,
      'distance_m', round(v_distance),
      'completed_quests', v_quests,
      'total_xp', p.xp,
      'tokens', p.tokens
    )
    from public.profiles p where p.id = v_uid
  );
end;
$$;

-- The current QR payload for the screen at the entrance. Refresh at refresh_at.
create function public.get_event_qr_payload(p_event_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_event public.events%rowtype;
  v_window bigint := private.qr_window(now());
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  select * into v_event from public.events where id = p_event_id;
  if not found or not (private.is_org_member(v_event.organization_id) or private.has_role('admin')) then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;
  if v_event.status <> 'approved' then
    return jsonb_build_object('success', false, 'error', 'event_unavailable');
  end if;
  return jsonb_build_object(
    'success', true,
    'payload', private.qr_payload('e', v_event.id, v_window,
      (select s.secret from public.event_secrets s where s.event_id = v_event.id)),
    'window_seconds', private.qr_window_seconds(),
    'refresh_at', to_timestamp((v_window + 1) * private.qr_window_seconds())
  );
end;
$$;

create function public.get_venue_qr_payload(p_venue_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_venue public.venues%rowtype;
  v_window bigint := private.qr_window(now());
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  select * into v_venue from public.venues where id = p_venue_id;
  if not found or not (
    (v_venue.organization_id is not null and private.is_org_member(v_venue.organization_id))
    or private.has_role('admin')
  ) then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;
  return jsonb_build_object(
    'success', true,
    'payload', private.qr_payload('v', v_venue.id, v_window,
      (select s.secret from public.venue_secrets s where s.venue_id = v_venue.id)),
    'window_seconds', private.qr_window_seconds(),
    'refresh_at', to_timestamp((v_window + 1) * private.qr_window_seconds())
  );
end;
$$;

-- ============================================================================================
-- RPC: rewards
-- ============================================================================================

-- Holds the tokens and returns a 6-digit code valid for private.redemption_hold().
-- A hold that nobody confirms simply stops counting after expires_at (no cron needed).
create function public.redeem_reward_start(p_reward_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_reward public.rewards%rowtype;
  v_existing public.reward_redemptions%rowtype;
  v_local timestamp := now() at time zone private.app_timezone();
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

  select * into v_reward from public.rewards where id = p_reward_id and status = 'approved' for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'reward_unavailable');
  end if;
  if (v_reward.available_from is not null and v_local::date < v_reward.available_from)
     or (v_reward.available_until is not null and v_local::date > v_reward.available_until)
     or (v_reward.available_days is not null
         and not (extract(isodow from v_local)::smallint = any (v_reward.available_days)))
     or (v_reward.available_start_time is not null and v_local::time < v_reward.available_start_time)
     or (v_reward.available_end_time is not null and v_local::time > v_reward.available_end_time) then
    return jsonb_build_object('success', false, 'error', 'reward_not_available_now');
  end if;

  -- Serializes this user's redemptions: two parallel starts cannot spend the same tokens.
  select p.tokens into v_tokens from public.profiles p where p.id = v_uid for update;

  update public.reward_redemptions set status = 'expired'
  where organization_id = v_reward.organization_id and status = 'pending' and expires_at <= now();

  select * into v_existing from public.reward_redemptions
  where user_id = v_uid and reward_id = v_reward.id and status = 'pending' and expires_at > now();
  if found then
    return jsonb_build_object('success', true, 'duplicate', true, 'redemption_id', v_existing.id,
      'code', v_existing.code, 'expires_at', v_existing.expires_at, 'token_cost', v_existing.token_cost);
  end if;

  select max(confirmed_at) into v_last_confirmed from public.reward_redemptions
  where user_id = v_uid and reward_id = v_reward.id and status = 'confirmed';
  if v_last_confirmed is not null
     and v_last_confirmed > now() - make_interval(days => v_reward.redeem_cooldown_days) then
    return jsonb_build_object('success', false, 'error', 'cooldown',
      'available_at', v_last_confirmed + make_interval(days => v_reward.redeem_cooldown_days));
  end if;

  if v_reward.stock is not null and v_reward.stock - (
       select count(*) from public.reward_redemptions r
       where r.reward_id = v_reward.id and r.status = 'pending' and r.expires_at > now()
     ) <= 0 then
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
    'expires_at', v_expires_at, 'token_cost', v_reward.token_cost,
    'tokens_available', v_tokens - v_held - v_reward.token_cost);
end;
$$;

-- Partner staff confirm the code shown by the student. Only then are tokens taken for good.
create function public.redeem_reward_confirm(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text := trim(p_code);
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

  -- expires_at is checked regardless of status: an old hold is never confirmed.
  select r.* into v_redemption from public.reward_redemptions r
  where r.code = v_code and r.status = 'pending' and r.expires_at > now()
    and exists (select 1 from public.organization_members m
                where m.organization_id = r.organization_id and m.user_id = v_uid)
  for update;
  if not found then
    if exists (select 1 from public.reward_redemptions r
               join public.organization_members m on m.organization_id = r.organization_id and m.user_id = v_uid
               where r.code = v_code and r.status in ('pending', 'expired') and r.expires_at <= now()) then
      return jsonb_build_object('success', false, 'error', 'code_expired');
    end if;
    return jsonb_build_object('success', false, 'error', 'invalid_code');
  end if;

  select p.tokens into v_tokens from public.profiles p where p.id = v_redemption.user_id for update;
  select * into v_reward from public.rewards where id = v_redemption.reward_id for update;
  if v_tokens < v_redemption.token_cost then
    return jsonb_build_object('success', false, 'error', 'insufficient_tokens');
  end if;
  if v_reward.stock is not null and v_reward.stock <= 0 then
    return jsonb_build_object('success', false, 'error', 'out_of_stock');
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

-- SECURITY INVOKER: reads only what RLS already lets the caller see.
create function public.get_my_profile()
returns table (
  id uuid, first_name text, last_name text, avatar_url text, locale text,
  university_id text, university_name text, membership_status public.membership_status,
  total_xp integer, tokens integer, tokens_available integer,
  level integer, level_xp_start integer, next_level_xp integer
)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.first_name, p.last_name, p.avatar_url, p.locale,
    u.id, u.name, m.status,
    p.xp, p.tokens,
    p.tokens - coalesce((select sum(r.token_cost) from public.reward_redemptions r
                         where r.user_id = p.id and r.status = 'pending' and r.expires_at > now()), 0)::integer,
    l.level, l.level_xp_start, l.next_level_xp
  from public.profiles p
  left join public.user_university_memberships m on m.user_id = p.id
  left join public.universities u on u.id = m.university_id
  cross join lateral private.level_for_xp(p.xp) l
  where p.id = auth.uid();
$$;

create function public.my_quests()
returns table (
  id uuid, title text, status text, stops_total integer, stops_completed integer,
  duration_minutes integer, xp_reward integer, token_reward integer,
  image_url text, image_blurhash text
)
language sql stable security invoker set search_path = '' as $$
  select q.id, q.title,
    case when c.quest_id is not null then 'completed'
         when coalesce(done.n, 0) > 0 then 'in_progress'
         else 'available' end,
    coalesce(total.n, 0)::integer, coalesce(done.n, 0)::integer,
    q.duration_minutes, q.xp_reward, q.token_reward, q.image_url, q.image_blurhash
  from public.quests q
  left join public.quest_completions c on c.quest_id = q.id and c.user_id = auth.uid()
  left join lateral (select count(*) as n from public.quest_stops s where s.quest_id = q.id) total on true
  left join lateral (
    select count(*) as n from public.quest_stop_completions sc
    join public.quest_stops s on s.id = sc.quest_stop_id
    where s.quest_id = q.id and sc.user_id = auth.uid()
  ) done on true
  where q.status = 'approved'
    and q.city_id = (select p.city_id from public.profiles p where p.id = auth.uid())
    and (c.quest_id is not null or (
      (q.available_from is null or q.available_from <= now())
      and (q.available_until is null or q.available_until > now())
    ))
  order by q.created_at;
$$;

create function public.my_passport()
returns table (venue_id uuid, venue_name text, short_name text, collected_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select v.id, v.name, v.short_name, min(c.created_at)
  from public.venues v
  left join public.check_ins c on c.venue_id = v.id and c.user_id = auth.uid()
  where v.city_id = (select p.city_id from public.profiles p where p.id = auth.uid())
  group by v.id
  order by min(c.created_at) nulls last, v.name;
$$;

-- Average XP earned in the period per active student (verified members with any XP in the
-- period). Periods follow the Europe/Warsaw calendar. Universities below
-- private.ranking_min_active_students() are left out (small groups stay hidden).
create function public.university_ranking(p_period text)
returns table (
  university_id text, name text, short_name text, rank integer,
  avg_xp integer, active_students integer, is_mine boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_tz text := private.app_timezone();
  v_start timestamptz;
  v_end timestamptz;
  v_city text;
  v_mine text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_period not in ('month', 'year') then
    raise exception 'invalid_period' using errcode = '22023';
  end if;

  v_start := date_trunc(p_period, now() at time zone v_tz) at time zone v_tz;
  v_end := (date_trunc(p_period, now() at time zone v_tz) + ('1 ' || p_period)::interval) at time zone v_tz;
  select p.city_id into v_city from public.profiles p where p.id = v_uid;
  select m.university_id into v_mine from public.user_university_memberships m
  where m.user_id = v_uid and m.status = 'verified';

  return query
  with earned as (
    select m.university_id, x.user_id, sum(x.amount) as xp
    from public.xp_transactions x
    join public.user_university_memberships m on m.user_id = x.user_id and m.status = 'verified'
    where x.created_at >= v_start and x.created_at < v_end
    group by m.university_id, x.user_id
  ), agg as (
    select u.id, u.name, u.short_name, count(*)::integer as active, sum(e.xp) as total
    from public.universities u
    join earned e on e.university_id = u.id
    where u.city_id = v_city
    group by u.id
    having count(*) >= private.ranking_min_active_students()
  )
  select a.id, a.name, a.short_name,
    (row_number() over (order by a.total::numeric / a.active desc, a.active desc, a.name))::integer,
    round(a.total::numeric / a.active)::integer,
    a.active,
    a.id = v_mine
  from agg a
  order by 4;
end;
$$;

-- Starts (or changes) the user's university membership. Admin verifies it.
create function public.set_my_university(p_university_id text, p_student_email text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(trim(p_student_email));
  v_domain text := split_part(lower(trim(p_student_email)), '@', 2);
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then
    return jsonb_build_object('success', false, 'error', 'invalid_email');
  end if;
  if not exists (
    select 1 from public.university_email_domains d
    where d.university_id = p_university_id and (v_domain = d.domain or v_domain like '%.' || d.domain)
  ) then
    return jsonb_build_object('success', false, 'error', 'email_domain_mismatch');
  end if;

  insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at)
  values (v_uid, p_university_id, v_email, 'pending', null)
  on conflict (user_id) do update set
    university_id = excluded.university_id,
    student_email = excluded.student_email,
    status = case when public.user_university_memberships.university_id = excluded.university_id
                   and public.user_university_memberships.student_email = excluded.student_email
                  then public.user_university_memberships.status else 'pending' end,
    verified_at = case when public.user_university_memberships.university_id = excluded.university_id
                        and public.user_university_memberships.student_email = excluded.student_email
                       then public.user_university_memberships.verified_at else null end;

  return (select jsonb_build_object('success', true, 'status', m.status)
          from public.user_university_memberships m where m.user_id = v_uid);
end;
$$;

-- Called by the places-search Edge Function with the user's JWT. true = allowed.
create function public.consume_places_search_quota()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  return private.hit_rate_limit('places_search', auth.uid(), private.places_search_max_per_minute());
end;
$$;

-- ============================================================================================
-- Row Level Security
-- ============================================================================================

alter table public.cities enable row level security;
alter table public.universities enable row level security;
alter table public.university_email_domains enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_university_memberships enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.venues enable row level security;
alter table public.venue_secrets enable row level security;
alter table public.events enable row level security;
alter table public.event_secrets enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.check_ins enable row level security;
alter table public.check_in_attempts enable row level security;
alter table public.rate_limits enable row level security;
alter table public.quests enable row level security;
alter table public.quest_stops enable row level security;
alter table public.quest_stop_completions enable row level security;
alter table public.quest_completions enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.token_transactions enable row level security;
alter table public.organization_follows enable row level security;
alter table public.user_notifications enable row level security;
alter table public.audit_log enable row level security;

-- Reference data: readable when signed in, written by admins.
create policy "Signed-in users read cities" on public.cities for select to authenticated using (true);
create policy "Admins manage cities" on public.cities for all to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

create policy "Signed-in users read universities" on public.universities for select to authenticated using (true);
create policy "Admins manage universities" on public.universities for all to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

create policy "Signed-in users read university domains" on public.university_email_domains
  for select to authenticated using (true);
create policy "Admins manage university domains" on public.university_email_domains for all to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

-- Profiles: own row (or admin). No INSERT (handle_new_user), no DELETE (account deletion
-- goes through auth). UPDATE limited to personal columns by column grants below.
create policy "Users read own profile, admins all" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.has_role('admin')));
create policy "Users update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Users read own roles, admins all" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy "Admins grant roles" on public.user_roles for insert to authenticated
  with check ((select private.has_role('admin')));
create policy "Admins revoke roles" on public.user_roles for delete to authenticated
  using ((select private.has_role('admin')));

create policy "Users read own membership, admins all" on public.user_university_memberships
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy "Admins verify memberships" on public.user_university_memberships for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

create policy "Signed-in users read organizations" on public.organizations for select to authenticated using (true);
create policy "Admins manage organizations" on public.organizations for all to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

create policy "Members read their organization, admins all" on public.organization_members
  for select to authenticated
  using ((select private.is_org_member(organization_id)) or (select private.has_role('admin')));
create policy "Admins add members" on public.organization_members for insert to authenticated
  with check ((select private.has_role('admin')));
create policy "Admins remove members" on public.organization_members for delete to authenticated
  using ((select private.has_role('admin')));

create policy "Signed-in users read venues" on public.venues for select to authenticated using (true);
create policy "Admins manage venues" on public.venues for all to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

-- Events: approved for everyone; organizers manage their organization's events.
create policy "Read approved events, own organization's, admins all" on public.events for select to authenticated
  using (status = 'approved' or (select private.is_org_member(organization_id)) or (select private.has_role('admin')));
create policy "Organizers submit events" on public.events for insert to authenticated
  with check (
    ((select private.has_role('organizer')) and (select private.is_org_member(organization_id))
      and status in ('draft', 'pending'))
    or (select private.has_role('admin'))
  );
create policy "Organizers edit own events, admins all" on public.events for update to authenticated
  using (((select private.has_role('organizer')) and (select private.is_org_member(organization_id)))
    or (select private.has_role('admin')))
  with check (((select private.has_role('organizer')) and (select private.is_org_member(organization_id))
      and status in ('draft', 'pending'))
    or (select private.has_role('admin')));
create policy "Organizers delete drafts, admins all" on public.events for delete to authenticated
  using (((select private.has_role('organizer')) and (select private.is_org_member(organization_id))
      and status = 'draft')
    or (select private.has_role('admin')));

create policy "Users read own RSVPs, admins all" on public.event_rsvps for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy "Users RSVP to upcoming approved events" on public.event_rsvps for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.events e where e.id = event_id and e.status = 'approved' and e.ends_at > now()));
create policy "Users change own RSVP" on public.event_rsvps for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.events e where e.id = event_id and e.status = 'approved' and e.ends_at > now()));
create policy "Users remove own RSVP" on public.event_rsvps for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Users read own check-ins, admins all" on public.check_ins for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));

-- check_in_attempts, rate_limits, event_secrets, venue_secrets: no policies (server only).

create policy "Read approved quests, own organization's, admins all" on public.quests for select to authenticated
  using (status = 'approved' or (select private.is_org_member(organization_id)) or (select private.has_role('admin')));
create policy "Organizers submit quests" on public.quests for insert to authenticated
  with check (
    ((select private.has_role('organizer')) and (select private.is_org_member(organization_id))
      and status in ('draft', 'pending'))
    or (select private.has_role('admin'))
  );
create policy "Organizers edit own quests, admins all" on public.quests for update to authenticated
  using (((select private.has_role('organizer')) and (select private.is_org_member(organization_id)))
    or (select private.has_role('admin')))
  with check (((select private.has_role('organizer')) and (select private.is_org_member(organization_id))
      and status in ('draft', 'pending'))
    or (select private.has_role('admin')));
create policy "Organizers delete draft quests, admins all" on public.quests for delete to authenticated
  using (((select private.has_role('organizer')) and (select private.is_org_member(organization_id))
      and status = 'draft')
    or (select private.has_role('admin')));

create policy "Read stops of visible quests" on public.quest_stops for select to authenticated
  using (exists (select 1 from public.quests q where q.id = quest_id));
create policy "Organizers manage stops of own draft quests, admins all" on public.quest_stops
  for all to authenticated
  using (exists (select 1 from public.quests q where q.id = quest_id and (
    (select private.has_role('admin'))
    or ((select private.has_role('organizer')) and private.is_org_member(q.organization_id)
        and q.status in ('draft', 'pending')))))
  with check (exists (select 1 from public.quests q where q.id = quest_id and (
    (select private.has_role('admin'))
    or ((select private.has_role('organizer')) and private.is_org_member(q.organization_id)
        and q.status in ('draft', 'pending')))));

create policy "Users read own stop completions, admins all" on public.quest_stop_completions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy "Users read own quest completions, admins all" on public.quest_completions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));

create policy "Read approved rewards, own organization's, admins all" on public.rewards for select to authenticated
  using (status = 'approved' or (select private.is_org_member(organization_id)) or (select private.has_role('admin')));
create policy "Partners submit rewards" on public.rewards for insert to authenticated
  with check (
    ((select private.has_role('partner')) and (select private.is_org_member(organization_id))
      and status in ('draft', 'pending'))
    or (select private.has_role('admin'))
  );
create policy "Partners edit own rewards, admins all" on public.rewards for update to authenticated
  using (((select private.has_role('partner')) and (select private.is_org_member(organization_id)))
    or (select private.has_role('admin')))
  with check (((select private.has_role('partner')) and (select private.is_org_member(organization_id))
      and status in ('draft', 'pending'))
    or (select private.has_role('admin')));
create policy "Partners delete draft rewards, admins all" on public.rewards for delete to authenticated
  using (((select private.has_role('partner')) and (select private.is_org_member(organization_id))
      and status = 'draft')
    or (select private.has_role('admin')));

-- Partners never browse redemptions (personal data); they confirm a code through the RPC.
create policy "Users read own redemptions, admins all" on public.reward_redemptions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));

create policy "Users read own xp history, admins all" on public.xp_transactions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy "Users read own token history, admins all" on public.token_transactions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));

create policy "Users read own follows" on public.organization_follows for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users follow organizations" on public.organization_follows for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Users unfollow organizations" on public.organization_follows for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Users read own notifications" on public.user_notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users mark own notifications read" on public.user_notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "Admins read audit log" on public.audit_log for select to authenticated
  using ((select private.has_role('admin')));

-- ============================================================================================
-- Privileges: nothing by default, then exactly what the policies above need.
-- ============================================================================================

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public, anon, authenticated;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on public.cities, public.universities, public.university_email_domains,
  public.organizations, public.venues to authenticated;
grant insert, update, delete on public.cities, public.universities, public.university_email_domains,
  public.organizations, public.venues to authenticated;

grant select on public.profiles to authenticated;
grant update (first_name, last_name, avatar_url, city_id, locale) on public.profiles to authenticated;

grant select, insert, delete on public.user_roles to authenticated;
grant select on public.user_university_memberships to authenticated;
grant update (status, verified_at) on public.user_university_memberships to authenticated;
grant select, insert, delete on public.organization_members to authenticated;

grant select, insert, update, delete on public.events, public.quests, public.quest_stops, public.rewards
  to authenticated;
grant select, insert, delete on public.event_rsvps to authenticated;
grant update (status) on public.event_rsvps to authenticated;

grant select on public.check_ins, public.quest_stop_completions, public.quest_completions,
  public.reward_redemptions, public.xp_transactions, public.token_transactions, public.audit_log
  to authenticated;

grant select, insert, delete on public.organization_follows to authenticated;
grant select on public.user_notifications to authenticated;
grant update (read_at) on public.user_notifications to authenticated;

-- Functions: revoke everything, then grant the API.
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant execute on function
  public.check_in(uuid, text, double precision, double precision, double precision),
  public.check_in_venue(uuid, text, double precision, double precision, double precision),
  public.get_event_qr_payload(uuid),
  public.get_venue_qr_payload(uuid),
  public.redeem_reward_start(uuid),
  public.redeem_reward_confirm(text),
  public.get_my_profile(),
  public.my_quests(),
  public.my_passport(),
  public.university_ranking(text),
  public.set_my_university(text, text),
  public.consume_places_search_quota()
to authenticated;

-- Used inside RLS policies, storage policies and invoker functions; each answers only for
-- auth.uid() or is a pure computation.
grant execute on function
  private.has_role(public.app_role),
  private.is_org_member(uuid),
  private.can_manage_org_path(text),
  private.try_uuid(text),
  private.level_for_xp(integer),
  private.level_thresholds()
to authenticated;

grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;

-- ============================================================================================
-- Storage: public images (served by URL, no listing), 5 MB, JPEG/PNG/WebP.
-- Organization content under {organization_id}/..., avatars under {user_id}/...
-- EXIF (including location) is stripped by the client before upload.
-- ============================================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('quest-images', 'quest-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('reward-images', 'reward-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Org members read own content images" on storage.objects for select to authenticated
  using (bucket_id in ('event-images', 'quest-images', 'reward-images') and private.can_manage_org_path(name));
create policy "Org members upload content images" on storage.objects for insert to authenticated
  with check (bucket_id in ('event-images', 'quest-images', 'reward-images') and private.can_manage_org_path(name));
create policy "Org members update content images" on storage.objects for update to authenticated
  using (bucket_id in ('event-images', 'quest-images', 'reward-images') and private.can_manage_org_path(name))
  with check (bucket_id in ('event-images', 'quest-images', 'reward-images') and private.can_manage_org_path(name));
create policy "Org members delete content images" on storage.objects for delete to authenticated
  using (bucket_id in ('event-images', 'quest-images', 'reward-images') and private.can_manage_org_path(name));

create policy "Users read own avatar objects" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
