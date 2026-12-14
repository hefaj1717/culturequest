-- pgTAP: check in. Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;

-- Helpers (each test file runs in its own transaction, so they are repeated per file).
create temp table fx (k text primary key, id uuid not null);
grant select on fx to anon, authenticated;
create function pg_temp.new_user(p_key text, p_roles public.app_role[] default '{}') returns uuid
language plpgsql as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
          p_key || '@pgtap.test', jsonb_build_object('first_name', p_key));
  insert into public.user_roles (user_id, role) select v_id, r from unnest(p_roles) r on conflict do nothing;
  insert into fx values (p_key, v_id);
  return v_id;
end;
$$;
create function pg_temp.id(p_key text) returns uuid language sql stable as $$
  select id from fx where k = p_key
$$;
-- Use as: set local role authenticated; select pg_temp.login('student');  Back: reset role;
create function pg_temp.login(p_key text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', (select id from fx where k = p_key), 'role', 'authenticated')::text, true);
$$;

select plan(22);

select pg_temp.new_user('student', '{student}');
select pg_temp.new_user('spammer', '{student}');
select pg_temp.new_user('late', '{student}');
select pg_temp.new_user('noroles');
delete from public.user_roles where user_id = pg_temp.id('noroles');
select pg_temp.new_user('probe', '{student}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
insert into fx values ('org', gen_random_uuid()), ('venue', gen_random_uuid()),
  ('event', gen_random_uuid()), ('event_later', gen_random_uuid()), ('event_pending', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values (pg_temp.id('org'), 'institution', 'pgtap', 'Org');
insert into public.venues (id, city_id, name, short_name, latitude, longitude)
  values (pg_temp.id('venue'), 'pgtap', 'Centrum Spotkania Kultur', 'CSK', 51.2470, 22.5487);
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, xp_reward, token_reward, status) values
  (pg_temp.id('event'), pg_temp.id('org'), pg_temp.id('venue'), 'Now', 'music', now() - interval '10 minutes', now() + interval '2 hours', 50, 5, 'approved'),
  (pg_temp.id('event_later'), pg_temp.id('org'), pg_temp.id('venue'), 'Later', 'music', now() + interval '3 hours', now() + interval '5 hours', 50, 5, 'approved'),
  (pg_temp.id('event_pending'), pg_temp.id('org'), pg_temp.id('venue'), 'Pending', 'music', now() - interval '10 minutes', now() + interval '2 hours', 50, 5, 'pending');

-- QR payloads for the windows the tests need (made on the server side, as the panel would).
create temp table qr as
select e.k, w.offs, private.qr_payload('e', e.id, private.qr_window(now()) + w.offs, s.secret) as payload
from fx e join public.event_secrets s on s.event_id = e.id
cross join (values (0), (-1), (-2), (1)) w(offs)
where e.k like 'event%';
grant select on qr to authenticated;
create function pg_temp.qr(p_k text, p_offs int default 0) returns text language sql stable as $$
  select payload from qr where k = p_k and offs = p_offs
$$;

-- anon cannot even call it
set local role anon;
select throws_ok($$select public.check_in(gen_random_uuid(), 'x', 0, 0, 0)$$, '42501', null, 'anon cannot call check_in');
reset role;

set local role authenticated;
select pg_temp.login('noroles');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.2470, 22.5487, 10) ->> 'error', 'not_allowed', 'a user without the student role is rejected');

-- malformed codes (separate user, so the student stays below the attempt limit)
select pg_temp.login('probe');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event', 1), 51.2470, 22.5487, 10) ->> 'error', 'invalid_qr', 'code from a future window: rejected');
select is(public.check_in(pg_temp.id('event'), left(pg_temp.qr('event'), -1) || 'x', 51.2470, 22.5487, 10) ->> 'error', 'invalid_qr', 'tampered signature: rejected');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event_later'), 51.2470, 22.5487, 10) ->> 'error', 'invalid_qr', 'code of another event: rejected');
select is(public.check_in(pg_temp.id('event'), 'garbage', 51.2470, 22.5487, 10) ->> 'error', 'invalid_qr', 'garbage payload: rejected');

select pg_temp.login('student');
-- ~550 m north of the venue
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.2520, 22.5487, 10) ->> 'error', 'too_far', 'too far: rejected');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.2470, 22.5487, 150) ->> 'error', 'low_accuracy', 'GPS accuracy over 100 m: rejected');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event', -2), 51.2470, 22.5487, 10) ->> 'error', 'qr_expired', 'old code (two windows back): rejected');
select is(public.check_in(pg_temp.id('event_later'), pg_temp.qr('event_later'), 51.2470, 22.5487, 10) ->> 'error', 'event_not_started', 'too early (event in 3 h): rejected');
select is(public.check_in(pg_temp.id('event_pending'), pg_temp.qr('event_pending'), 51.2470, 22.5487, 10) ->> 'error', 'event_unavailable', 'unapproved event: rejected');

-- ~70 m away, 20 m accuracy
select results_eq($$
  select (r ->> 'success')::boolean, (r ->> 'xp_earned')::int, (r ->> 'tokens_earned')::int, (r ->> 'total_xp')::int
  from public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.24763, 22.5487, 20) r
$$, $$values (true, 50, 5, 50)$$, 'check-in OK: xp and tokens awarded');
select results_eq($$select distance_m between 60 and 80, accuracy_m from public.check_ins where user_id = auth.uid()$$,
  $$values (true, 20)$$, 'distance and accuracy stored');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.2470, 22.5487, 10) ->> 'error', 'already_checked_in', 'second check-in: rejected');
select results_eq($$select xp, tokens from public.profiles where id = auth.uid()$$, $$values (50, 5)$$, 'second check-in gave nothing');
select is((select count(*) from public.xp_transactions where user_id = auth.uid())::int, 1, 'one xp transaction');

-- the previous window is still accepted
select pg_temp.login('late');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event', -1), 51.2470, 22.5487, 10) ->> 'success', 'true', 'code from the previous window: accepted');

-- rate limit: 10 attempts per minute, the 11th is rejected even with a valid code
select pg_temp.login('spammer');
select is((select count(*) from generate_series(1, 10) i
           where public.check_in(pg_temp.id('event'), 'wrong', 51.2470, 22.5487, 10) ->> 'error' = 'invalid_qr')::int,
  10, '10 wrong attempts are answered normally');
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.2470, 22.5487, 10) ->> 'error', 'rate_limited', '11th attempt within a minute: rate_limited');
select is(public.check_in_venue(pg_temp.id('venue'), 'x', 51.2470, 22.5487, 10) ->> 'error', 'rate_limited', 'the limit also covers venue check-ins');
reset role;

select is((select count(*) from public.check_in_attempts where user_id = pg_temp.id('spammer'))::int, 12, 'every attempt is logged');
select is((select count(*) from public.check_in_attempts where user_id = pg_temp.id('student') and result = 'ok')::int, 1, 'successful attempt logged as ok');

select * from finish();
rollback;
