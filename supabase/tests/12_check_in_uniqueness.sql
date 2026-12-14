-- pgTAP: what blocks a second check-in, and what must not. Run: supabase test db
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

select plan(7);

select pg_temp.new_user('student', '{student}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
update public.profiles set city_id = 'pgtap' where id = pg_temp.id('student');
insert into fx values ('org', gen_random_uuid()), ('venue', gen_random_uuid()),
  ('event_a', gen_random_uuid()), ('event_b', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values (pg_temp.id('org'), 'institution', 'pgtap', 'Org');
insert into public.venues (id, city_id, organization_id, name, short_name, latitude, longitude)
  values (pg_temp.id('venue'), 'pgtap', pg_temp.id('org'), 'Dom test', 'Test', 44.4955, 11.3351);
-- Two events at the same venue, as field_test_event.sql makes them on every run.
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, xp_reward, token_reward, status) values
  (pg_temp.id('event_a'), pg_temp.id('org'), pg_temp.id('venue'), 'Test A', 'walk', now() - interval '5 minutes', now() + interval '1 hour', 50, 5, 'approved'),
  (pg_temp.id('event_b'), pg_temp.id('org'), pg_temp.id('venue'), 'Test B', 'walk', now() - interval '5 minutes', now() + interval '1 hour', 50, 5, 'approved');

create temp table qr as
select f.k, private.qr_payload('v', f.id, private.qr_window(now()), s.secret) as payload
from fx f join public.venue_secrets s on s.venue_id = f.id
union all
select f.k, private.qr_payload('e', f.id, private.qr_window(now()), s.secret)
from fx f join public.event_secrets s on s.event_id = f.id;
grant select on qr to authenticated;
create function pg_temp.qr(p_k text) returns text language sql stable as $$
  select payload from qr where k = p_k
$$;
create function pg_temp.result(r jsonb) returns text language sql immutable as $$
  select case when (r ->> 'success')::boolean then 'ok' else r ->> 'error' end
$$;

set local role authenticated;
select pg_temp.login('student');

-- The order from the failed field test: the venue code first, then the event at that venue.
select is(pg_temp.result(public.check_in_venue(pg_temp.id('venue'), pg_temp.qr('venue'), 44.4955, 11.3351, 7)),
  'ok', 'venue check-in without an event');
select is(pg_temp.result(public.check_in(pg_temp.id('event_a'), pg_temp.qr('event_a'), 44.4955, 11.3351, 10)),
  'ok', 'a venue check-in does not block an event at that venue');
select is(pg_temp.result(public.check_in(pg_temp.id('event_b'), pg_temp.qr('event_b'), 44.4955, 11.3351, 10)),
  'ok', 'another event at the same venue: a new check-in');
select is(pg_temp.result(public.check_in(pg_temp.id('event_a'), pg_temp.qr('event_a'), 44.4955, 11.3351, 10)),
  'already_checked_in', 'the same event twice: rejected');
select is(pg_temp.result(public.check_in_venue(pg_temp.id('venue'), pg_temp.qr('venue'), 44.4955, 11.3351, 7)),
  'already_checked_in', 'the same venue without an event twice: rejected');
reset role;

select results_eq($$
  select count(*) filter (where event_id is null)::int, count(*) filter (where event_id is not null)::int
  from public.check_ins where user_id = pg_temp.id('student')
$$, $$values (1, 2)$$, 'one venue check-in and two event check-ins stored');
select is((select xp from public.profiles where id = pg_temp.id('student')), 110,
  'XP: 10 for the venue + 50 for each event');

select * from finish();
rollback;
