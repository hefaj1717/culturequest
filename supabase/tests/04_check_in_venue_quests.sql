-- pgTAP: check in venue quests. Run: supabase test db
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

select plan(19);

select pg_temp.new_user('student', '{student}');
select pg_temp.new_user('organizer', '{student,organizer}');
select pg_temp.new_user('stranger', '{student,organizer}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
update public.profiles set city_id = 'pgtap' where id = pg_temp.id('student');
insert into fx values ('org', gen_random_uuid()), ('va', gen_random_uuid()), ('vb', gen_random_uuid()),
  ('vc', gen_random_uuid()), ('event_c', gen_random_uuid()), ('quest', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values (pg_temp.id('org'), 'institution', 'pgtap', 'Teatr NN');
insert into public.organization_members values (pg_temp.id('org'), pg_temp.id('organizer'));
insert into public.venues (id, city_id, organization_id, name, short_name, latitude, longitude) values
  (pg_temp.id('va'), 'pgtap', pg_temp.id('org'), 'Brama Krakowska', 'Brama Krakowska', 51.2473, 22.5659),
  (pg_temp.id('vb'), 'pgtap', pg_temp.id('org'), 'Trybunał Koronny', 'Trybunał', 51.2477, 22.5680),
  (pg_temp.id('vc'), 'pgtap', pg_temp.id('org'), 'Brama Grodzka', 'Teatr NN', 51.2499, 22.5701);
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, xp_reward, token_reward, status)
  values (pg_temp.id('event_c'), pg_temp.id('org'), pg_temp.id('vc'), 'Spacer', 'walk', now() - interval '5 minutes', now() + interval '1 hour', 50, 5, 'approved');
insert into public.quests (id, organization_id, city_id, title, xp_reward, token_reward, status)
  values (pg_temp.id('quest'), pg_temp.id('org'), 'pgtap', 'Szlak bram', 150, 15, 'approved');
insert into public.quest_stops (quest_id, venue_id, position) values
  (pg_temp.id('quest'), pg_temp.id('va'), 1), (pg_temp.id('quest'), pg_temp.id('vb'), 2), (pg_temp.id('quest'), pg_temp.id('vc'), 3);

create temp table qr as
select v.k, w.offs, private.qr_payload('v', v.id, private.qr_window(now()) + w.offs, s.secret) as payload
from fx v join public.venue_secrets s on s.venue_id = v.id cross join (values (0), (-2)) w(offs)
union all
select e.k, 0, private.qr_payload('e', e.id, private.qr_window(now()), s.secret)
from fx e join public.event_secrets s on s.event_id = e.id;
grant select on qr to authenticated;
create function pg_temp.qr(p_k text, p_offs int default 0) returns text language sql stable as $$
  select payload from qr where k = p_k and offs = p_offs
$$;

set local role authenticated;

-- QR payloads for venues: only members of the venue's organization (or admins)
select pg_temp.login('stranger');
select is(public.get_venue_qr_payload(pg_temp.id('va')) ->> 'error', 'not_allowed', 'non-member cannot get a venue QR');
select is(public.get_event_qr_payload(pg_temp.id('event_c')) ->> 'error', 'not_allowed', 'non-member cannot get an event QR');
select pg_temp.login('organizer');
select is(public.get_venue_qr_payload(pg_temp.id('va')) ->> 'payload', pg_temp.qr('va'), 'member gets the current venue QR');
select is(public.get_event_qr_payload(pg_temp.id('event_c')) ->> 'payload', pg_temp.qr('event_c'), 'member gets the current event QR');

select pg_temp.login('student');
select is(public.check_in_venue(pg_temp.id('va'), pg_temp.qr('va'), 51.2600, 22.5659, 10) ->> 'error', 'too_far', 'venue: too far rejected');
select is(public.check_in_venue(pg_temp.id('va'), pg_temp.qr('va', -2), 51.2473, 22.5659, 10) ->> 'error', 'qr_expired', 'venue: old code rejected');
select is(public.check_in_venue(pg_temp.id('va'), pg_temp.qr('vb'), 51.2473, 22.5659, 10) ->> 'error', 'invalid_qr', 'venue: code of another venue rejected');

select results_eq($$select (r ->> 'success')::boolean, (r ->> 'xp_earned')::int, jsonb_array_length(r -> 'completed_quests')
  from public.check_in_venue(pg_temp.id('va'), pg_temp.qr('va'), 51.2473, 22.5659, 10) r$$,
  $$values (true, 10, 0)$$, 'venue check-in OK without an event');
select results_eq($$select status, stops_completed, stops_total from public.my_quests() where id = pg_temp.id('quest')$$,
  $$values ('in_progress'::text, 1, 3)$$, 'quest in progress: 1 of 3');
select is(public.check_in_venue(pg_temp.id('va'), pg_temp.qr('va'), 51.2473, 22.5659, 10) ->> 'error', 'already_checked_in', 'venue: second check-in rejected');

select is(public.check_in_venue(pg_temp.id('vb'), pg_temp.qr('vb'), 51.2477, 22.5680, 10) ->> 'success', 'true', 'second stop checked in');

-- the last stop is reached through an event at that venue
select results_eq($$select (r ->> 'success')::boolean, r -> 'completed_quests' -> 0 ->> 'title',
    (r -> 'completed_quests' -> 0 ->> 'xp_earned')::int, (r -> 'completed_quests' -> 0 ->> 'tokens_earned')::int,
    (r ->> 'total_xp')::int, (r ->> 'tokens')::int
  from public.check_in(pg_temp.id('event_c'), pg_temp.qr('event_c'), 51.2499, 22.5701, 10) r$$,
  $$values (true, 'Szlak bram', 150, 15, 220, 20)$$,
  'event check-in completes the last stop: quest xp and tokens awarded (10+10+50+150 xp, 5+15 tokens)');
select results_eq($$select status, stops_completed from public.my_quests() where id = pg_temp.id('quest')$$,
  $$values ('completed'::text, 3)$$, 'quest completed');
select is((select count(*) from public.quest_completions where user_id = auth.uid())::int, 1, 'one quest completion row');
select is((select count(*) from public.xp_transactions where user_id = auth.uid() and source_type = 'quest')::int, 1, 'quest xp awarded once');
select is((select count(*) from public.my_passport() where collected_at is not null)::int, 3, 'passport: three stamps');
reset role;

select is((select xp from public.profiles where id = pg_temp.id('student')), 220, 'profile xp matches the ledger');
select is((select sum(amount) from public.xp_transactions where user_id = pg_temp.id('student'))::int, 220, 'xp ledger sum');
select is((select sum(amount) from public.token_transactions where user_id = pg_temp.id('student'))::int, 20, 'token ledger sum');

select * from finish();
rollback;
