-- 0002: onboarding (age 16+, onboarding finished) and university membership verified by a code
-- sent to the student e-mail, without manual approval.
--
-- Flow in the app (stage 3):
--   1. claim_university_from_login_email(): the confirmed login e-mail has a university domain
--      -> membership verified right away, the picker is skipped.
--   2. set_my_university(id | null): pick a university ("Nie studiuję" = null). Unverified
--      unless the login e-mail matches that university.
--   3. Edge Function student-email-code -> issue_student_email_code() (service_role only) creates
--      a 6-digit code valid 15 min and e-mails it. Max 3 sends per hour.
--   4. verify_student_email_code(code) -> membership verified. Max 5 wrong tries per code.
-- One student e-mail can verify only one account. Admins may still change the status by hand
-- (memberships_audit writes every status change to audit_log).

-- ============================================================================================
-- Settings
-- ============================================================================================

create function private.student_email_code_ttl() returns interval
language sql immutable set search_path = '' as $$ select interval '15 minutes' $$;

create function private.student_email_code_max_sends_per_hour() returns integer
language sql immutable set search_path = '' as $$ select 3 $$;

create function private.student_email_code_max_attempts() returns integer
language sql immutable set search_path = '' as $$ select 5 $$;

create function private.student_email_verify_max_per_minute() returns integer
language sql immutable set search_path = '' as $$ select 10 $$;

-- ============================================================================================
-- Tables
-- ============================================================================================

alter table public.profiles
  add column age_confirmed_at timestamptz,
  add column onboarding_completed_at timestamptz;
comment on column public.profiles.age_confirmed_at is
  'User declared to be 16 or older. Set by handle_new_user (sign-up form) or confirm_age() (OAuth).';
comment on column public.profiles.onboarding_completed_at is 'Set by complete_onboarding().';

-- Without a student e-mail the membership is just "my university" (status pending, not ranked).
alter table public.user_university_memberships alter column student_email drop not null;
comment on column public.user_university_memberships.student_email is
  'E-mail that proved the membership (code or confirmed login e-mail). Null until verified, '
  'or when an admin verified by hand.';

create unique index user_university_memberships_verified_email_key
  on public.user_university_memberships (student_email) where status = 'verified';

-- Pending codes. Only the hash is kept; nobody but the SECURITY DEFINER functions reads it.
create table public.student_email_verifications (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  university_id text not null references public.universities (id) on delete cascade,
  student_email text not null check (student_email = lower(student_email)),
  code_hash bytea not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.student_email_verifications enable row level security;
revoke all on public.student_email_verifications from public, anon, authenticated;

-- ============================================================================================
-- Helpers
-- ============================================================================================

-- University whose e-mail domain (or a subdomain of it) matches the address. Null if none.
create function private.university_for_email(p_email text) returns text
language sql stable security definer set search_path = '' as $$
  select d.university_id
  from public.university_email_domains d
  where split_part(lower(trim(p_email)), '@', 2) = d.domain
     or split_part(lower(trim(p_email)), '@', 2) like '%.' || d.domain
  order by length(d.domain) desc, d.university_id
  limit 1
$$;

create function private.is_student_email_taken(p_email text, p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_university_memberships m
    where m.student_email = lower(trim(p_email)) and m.status = 'verified' and m.user_id <> p_user_id
  )
$$;

create function private.student_email_code_hash(p_user_id uuid, p_code text) returns bytea
language sql immutable set search_path = '' as $$
  select sha256(convert_to(p_user_id::text || ':' || p_code, 'UTF8'))
$$;

-- Fixed buckets of any length ('minute', 'hour', ...) on top of public.rate_limits.
create function private.hit_rate_limit_per(p_bucket text, p_user_id uuid, p_max integer, p_unit text)
returns boolean language plpgsql set search_path = '' as $$
declare
  v_hits integer;
begin
  insert into public.rate_limits as r (bucket, user_id, window_start, hits)
  values (p_bucket, p_user_id, date_trunc(p_unit, now()), 1)
  on conflict (bucket, user_id, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  return v_hits <= p_max;
end;
$$;

-- Verifies the membership with the confirmed login e-mail when it belongs to the university.
create function private.try_verify_with_login_email(p_user_id uuid, p_university_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  select lower(u.email) into v_email from auth.users u
  where u.id = p_user_id and u.email_confirmed_at is not null;
  if v_email is null
     or private.university_for_email(v_email) is distinct from p_university_id
     or private.is_student_email_taken(v_email, p_user_id) then
    return false;
  end if;

  insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at)
  values (p_user_id, p_university_id, v_email, 'verified', now())
  on conflict (user_id) do update set
    university_id = excluded.university_id, student_email = excluded.student_email,
    status = 'verified', verified_at = now();
  delete from public.student_email_verifications where user_id = p_user_id;
  return true;
end;
$$;

-- ============================================================================================
-- New users: the sign-up form sends { first_name, locale, age_confirmed: true }.
-- ============================================================================================

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, first_name, last_name, locale, age_confirmed_at)
  values (
    new.id,
    nullif(left(trim(v_meta ->> 'first_name'), 50), ''),
    nullif(left(trim(v_meta ->> 'last_name'), 50), ''),
    case when v_meta ->> 'locale' in ('pl', 'en') then v_meta ->> 'locale' else 'pl' end,
    case when v_meta ->> 'age_confirmed' = 'true' then now() end
  )
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'student')
  on conflict do nothing;
  return new;
end;
$$;

-- ============================================================================================
-- RPC: onboarding
-- ============================================================================================

-- OAuth sign-ups never saw the sign-up form, so they declare their age here. Idempotent.
create function public.confirm_age() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  update public.profiles set age_confirmed_at = coalesce(age_confirmed_at, now())
  where id = auth.uid();
  return jsonb_build_object('success', true);
end;
$$;

create function public.complete_onboarding() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_profile public.profiles%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.age_confirmed_at is null then
    return jsonb_build_object('success', false, 'error', 'age_not_confirmed');
  end if;
  if v_profile.first_name is null then
    return jsonb_build_object('success', false, 'error', 'name_missing');
  end if;
  update public.profiles set onboarding_completed_at = coalesce(onboarding_completed_at, now())
  where id = auth.uid();
  return jsonb_build_object('success', true);
end;
$$;

-- ============================================================================================
-- RPC: university membership
-- ============================================================================================

-- Onboarding step 1: skip the picker when the confirmed login e-mail is a student e-mail.
create function public.claim_university_from_login_email() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_university text;
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;
  if exists (select 1 from public.user_university_memberships m
             where m.user_id = v_uid and m.status = 'verified') then
    return jsonb_build_object('success', false, 'error', 'already_verified');
  end if;
  select private.university_for_email(u.email) into v_university
  from auth.users u where u.id = v_uid and u.email_confirmed_at is not null;
  if v_university is null or not private.try_verify_with_login_email(v_uid, v_university) then
    return jsonb_build_object('success', false, 'error', 'no_match');
  end if;
  return jsonb_build_object('success', true, 'university_id', v_university, 'status', 'verified');
end;
$$;

drop function public.set_my_university(text, text);

-- Picks the university (null = "Nie studiuję"). Choosing again the same one keeps its status.
create function public.set_my_university(p_university_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;

  if p_university_id is null then
    delete from public.student_email_verifications where user_id = v_uid;
    delete from public.user_university_memberships where user_id = v_uid;
    return jsonb_build_object('success', true, 'status', null);
  end if;

  if not exists (select 1 from public.universities u where u.id = p_university_id) then
    return jsonb_build_object('success', false, 'error', 'unknown_university');
  end if;

  if not exists (select 1 from public.user_university_memberships m
                 where m.user_id = v_uid and m.university_id = p_university_id)
     and not private.try_verify_with_login_email(v_uid, p_university_id) then
    delete from public.student_email_verifications where user_id = v_uid;
    insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at)
    values (v_uid, p_university_id, null, 'pending', null)
    on conflict (user_id) do update set
      university_id = excluded.university_id, student_email = null, status = 'pending', verified_at = null;
  end if;

  return (select jsonb_build_object('success', true, 'status', m.status)
          from public.user_university_memberships m where m.user_id = v_uid);
end;
$$;

-- Called only by the student-email-code Edge Function (service_role), which takes the user id
-- from the verified JWT and e-mails the returned code. Never exposed to the app: a code the
-- caller can read would prove nothing about the mailbox.
create function public.issue_student_email_code(p_user_id uuid, p_student_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_student_email));
  v_membership public.user_university_memberships%rowtype;
  v_code text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role only' using errcode = '42501';
  end if;
  if p_user_id is null or not exists (
    select 1 from public.user_roles r where r.user_id = p_user_id and r.role = 'student'
  ) then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;

  select * into v_membership from public.user_university_memberships m where m.user_id = p_user_id;
  if not found then
    return jsonb_build_object('success', false, 'error', 'no_university');
  end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then
    return jsonb_build_object('success', false, 'error', 'invalid_email');
  end if;
  if private.university_for_email(v_email) is distinct from v_membership.university_id then
    return jsonb_build_object('success', false, 'error', 'email_domain_mismatch');
  end if;
  if v_membership.status = 'verified' and v_membership.student_email = v_email then
    return jsonb_build_object('success', false, 'error', 'already_verified');
  end if;
  if private.is_student_email_taken(v_email, p_user_id) then
    return jsonb_build_object('success', false, 'error', 'email_taken');
  end if;
  if not private.hit_rate_limit_per('student_email_code', p_user_id,
                                    private.student_email_code_max_sends_per_hour(), 'hour') then
    return jsonb_build_object('success', false, 'error', 'rate_limited');
  end if;

  v_code := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
  insert into public.student_email_verifications
    (user_id, university_id, student_email, code_hash, attempts, expires_at)
  values (p_user_id, v_membership.university_id, v_email,
          private.student_email_code_hash(p_user_id, v_code), 0, now() + private.student_email_code_ttl())
  on conflict (user_id) do update set
    university_id = excluded.university_id, student_email = excluded.student_email,
    code_hash = excluded.code_hash, attempts = 0, expires_at = excluded.expires_at, created_at = now();

  return jsonb_build_object('success', true, 'code', v_code, 'student_email', v_email,
                            'expires_at', now() + private.student_email_code_ttl());
end;
$$;

create function public.verify_student_email_code(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_pending public.student_email_verifications%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if not private.has_role('student') then
    return jsonb_build_object('success', false, 'error', 'not_allowed');
  end if;
  if not private.hit_rate_limit('student_email_verify', v_uid, private.student_email_verify_max_per_minute()) then
    return jsonb_build_object('success', false, 'error', 'rate_limited');
  end if;

  select * into v_pending from public.student_email_verifications where user_id = v_uid for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'no_pending_code');
  end if;
  if v_pending.expires_at <= now() then
    delete from public.student_email_verifications where user_id = v_uid;
    return jsonb_build_object('success', false, 'error', 'code_expired');
  end if;
  if p_code is null or v_pending.code_hash <> private.student_email_code_hash(v_uid, trim(p_code)) then
    -- The last wrong try burns the code: a new one must be requested (max 3 per hour).
    if v_pending.attempts + 1 >= private.student_email_code_max_attempts() then
      delete from public.student_email_verifications where user_id = v_uid;
      return jsonb_build_object('success', false, 'error', 'too_many_attempts');
    end if;
    update public.student_email_verifications set attempts = attempts + 1 where user_id = v_uid;
    return jsonb_build_object('success', false, 'error', 'invalid_code',
      'attempts_left', private.student_email_code_max_attempts() - v_pending.attempts - 1);
  end if;

  delete from public.student_email_verifications where user_id = v_uid;
  -- The university may have changed (or the e-mail been verified elsewhere) since the code was sent.
  if not exists (select 1 from public.user_university_memberships m
                 where m.user_id = v_uid and m.university_id = v_pending.university_id) then
    return jsonb_build_object('success', false, 'error', 'university_changed');
  end if;
  if private.is_student_email_taken(v_pending.student_email, v_uid) then
    return jsonb_build_object('success', false, 'error', 'email_taken');
  end if;

  update public.user_university_memberships
  set student_email = v_pending.student_email, status = 'verified', verified_at = now()
  where user_id = v_uid;
  return jsonb_build_object('success', true, 'status', 'verified');
end;
$$;

-- ============================================================================================
-- Grants
-- ============================================================================================

revoke all on function
  private.student_email_code_ttl(),
  private.student_email_code_max_sends_per_hour(),
  private.student_email_code_max_attempts(),
  private.student_email_verify_max_per_minute(),
  private.university_for_email(text),
  private.is_student_email_taken(text, uuid),
  private.student_email_code_hash(uuid, text),
  private.hit_rate_limit_per(text, uuid, integer, text),
  private.try_verify_with_login_email(uuid, text),
  public.confirm_age(),
  public.complete_onboarding(),
  public.claim_university_from_login_email(),
  public.set_my_university(text),
  public.issue_student_email_code(uuid, text),
  public.verify_student_email_code(text)
from public, anon, authenticated;

grant execute on function
  public.confirm_age(),
  public.complete_onboarding(),
  public.claim_university_from_login_email(),
  public.set_my_university(text),
  public.verify_student_email_code(text)
to authenticated;

grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;
grant select, insert, update, delete on public.student_email_verifications to service_role;
