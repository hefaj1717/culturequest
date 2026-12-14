-- pgTAP: what a check-in answer tells the success screen (migration 0004). Run: supabase test db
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

select plan(13);

select pg_temp.new_user('student', '{student}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
update public.profiles set city_id = 'pgtap' where id = pg_temp.id('student');
insert into fx values ('org', gen_random_uuid()), ('va', gen_random_uuid()), ('vb', gen_random_uuid()),
  ('event', gen_random_uuid()), ('event_pending', gen_random_uuid()), ('quest', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values (pg_temp.id('org'), 'institution', 'pgtap', 'Teatr NN');
insert into public.venues (id, city_id, organization_id, name, short_name, latitude, longitude) values
  (pg_temp.id('va'), 'pgtap', pg_temp.id('org'), 'Brama Krakowska', 'Brama', 51.2473, 22.5659),
  (pg_temp.id('vb'), 'pgtap', pg_temp.id('org'), 'Centrum Spotkania Kultur', 'CSK', 51.2470, 22.5487);
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, xp_reward, token_reward, status) values
  (pg_temp.id('event'), pg_temp.id('org'), pg_temp.id('vb'), 'Koncert w CSK', 'music', now() - interval '5 minutes', now() + interval '1 hour', 50, 5, 'approved'),
  (pg_temp.id('event_pending'), pg_temp.id('org'), pg_temp.id('vb'), 'Tajny koncert', 'music', now() - interval '5 minutes', now() + interval '1 hour', 50, 5, 'pending');
-- One-stop quest worth 150 XP: completing it lifts the student from level 1 (0 XP) to 2 (160 XP).
insert into public.quests (id, organization_id, city_id, title, xp_reward, token_reward, status)
  values (pg_temp.id('quest'), pg_temp.id('org'), 'pgtap', 'Szlak bram', 150, 15, 'approved');
insert into public.quest_stops (quest_id, venue_id, position) values (pg_temp.id('quest'), pg_temp.id('va'), 1);

create temp table qr as
select v.k, private.qr_payload('v', v.id, private.qr_window(now()), s.secret) as payload
from fx v join public.venue_secrets s on s.venue_id = v.id
union all
select e.k, private.qr_payload('e', e.id, private.qr_window(now()), s.secret)
from fx e join public.event_secrets s on s.event_id = e.id;
grant select on qr to authenticated;
create function pg_temp.qr(p_k text) returns text language sql stable as $$
  select payload from qr where k = p_k
$$;

-- Only the public wrappers may reach the core: no grant to PUBLIC, anon or authenticated.
select is_empty($$
  select f, r from unnest(array[
    'private.check_in_event_core(uuid,text,double precision,double precision,double precision)',
    'private.check_in_venue_core(uuid,text,double precision,double precision,double precision)',
    'private.check_in_summary(jsonb,uuid,uuid)'
  ]) f cross join unnest(array['public', 'anon', 'authenticated']) r
  where has_function_privilege(r, f::regprocedure, 'execute')
$$, 'PUBLIC, anon and authenticated cannot execute the check-in core or the summary');
select is_empty($$
  select p.oid::regprocedure, a.grantee::regrole
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
  where n.nspname = 'private' and p.proname in ('check_in_event_core', 'check_in_venue_core', 'check_in_summary')
    and a.privilege_type = 'EXECUTE' and a.grantee not in (p.proowner, 'service_role'::regrole)
$$, 'the check-in core has no EXECUTE grant beyond its owner and service_role');
select ok(
  has_function_privilege('authenticated', 'public.check_in(uuid,text,double precision,double precision,double precision)', 'execute')
  and has_function_privilege('authenticated', 'public.check_in_venue(uuid,text,double precision,double precision,double precision)', 'execute'),
  'authenticated can call the check-in wrappers');

set local role anon;
select throws_ok($$select public.check_in_venue(gen_random_uuid(), 'x', 0, 0, 0)$$, '42501', null, 'anon cannot call check_in_venue');
reset role;

set local role authenticated;
select pg_temp.login('student');
select throws_ok(
  $$select private.check_in_event_core(gen_random_uuid(), 'x', 0, 0, 0)$$, '42501', null,
  'a student cannot call the event check-in core directly');
select throws_ok(
  $$select private.check_in_venue_core(gen_random_uuid(), 'x', 0, 0, 0)$$, '42501', null,
  'a student cannot call the venue check-in core directly');

-- venue check-in completes the quest: the level before counts the quest XP too
create temp table r_venue as
select public.check_in_venue(pg_temp.id('va'), pg_temp.qr('va'), 51.2473, 22.5659, 10) as r;
select results_eq($$
  select (r ->> 'success')::boolean, (r ->> 'total_xp')::int, (r ->> 'level')::int, (r ->> 'previous_level')::int from r_venue
$$, $$values (true, 160, 2, 1)$$, 'venue check-in with a finished quest: level 1 → 2');
select results_eq($$
  select r ->> 'venue_name', r ->> 'venue_short_name', (r ->> 'venue_id')::uuid from r_venue
$$, $$values ('Brama Krakowska', 'Brama', pg_temp.id('va'))$$, 'venue check-in names the venue');
select ok((select (r -> 'event_title') = 'null'::jsonb from r_venue), 'venue check-in has no event title');

-- event check-in: the event and its venue are named, no level change at 210 XP
create temp table r_event as
select public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.2470, 22.5487, 10) as r;
select results_eq($$
  select (r ->> 'success')::boolean, r ->> 'event_title', r ->> 'venue_name', r ->> 'venue_short_name' from r_event
$$, $$values (true, 'Koncert w CSK', 'Centrum Spotkania Kultur', 'CSK')$$, 'event check-in names the event and its venue');
select results_eq($$select (r ->> 'level')::int, (r ->> 'previous_level')::int from r_event$$,
  $$values (2, 2)$$, 'event check-in without a level change: same level before and after');

-- failures pass through untouched and name nothing
select is(public.check_in(pg_temp.id('event'), pg_temp.qr('event'), 51.2470, 22.5487, 10),
  '{"success": false, "error": "already_checked_in"}'::jsonb, 'a rejected check-in answers only the error');
select ok(not (public.check_in(pg_temp.id('event_pending'), pg_temp.qr('event_pending'), 51.2470, 22.5487, 10) ? 'event_title'),
  'an unapproved event is not named');
reset role;

select * from finish();
rollback;
