-- pgTAP: rls tables. Run: supabase test db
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

select plan(104);

-- Fixtures (as postgres)
select pg_temp.new_user('student', '{student}');
select pg_temp.new_user('student2', '{student}');
select pg_temp.new_user('organizer', '{student,organizer}');
select pg_temp.new_user('partner', '{student,partner}');
select pg_temp.new_user('admin', '{student,admin}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
insert into fx values
  ('org_a', gen_random_uuid()), ('org_b', gen_random_uuid()), ('org_p', gen_random_uuid()),
  ('venue', gen_random_uuid()), ('event_ok', gen_random_uuid()), ('event_pending', gen_random_uuid()),
  ('quest_ok', gen_random_uuid()), ('quest_pending', gen_random_uuid()),
  ('reward_ok', gen_random_uuid()), ('reward_pending', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values
  (pg_temp.id('org_a'), 'institution', 'pgtap', 'Org A'),
  (pg_temp.id('org_b'), 'institution', 'pgtap', 'Org B'),
  (pg_temp.id('org_p'), 'partner', 'pgtap', 'Partner P');
insert into public.organization_members values
  (pg_temp.id('org_a'), pg_temp.id('organizer')), (pg_temp.id('org_p'), pg_temp.id('partner'));
insert into public.venues (id, city_id, name, short_name, latitude, longitude)
  values (pg_temp.id('venue'), 'pgtap', 'Venue', 'VV', 51.0, 22.0);
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, status) values
  (pg_temp.id('event_ok'), pg_temp.id('org_a'), pg_temp.id('venue'), 'Approved', 'music', now() + interval '1 day', now() + interval '2 days', 'approved'),
  (pg_temp.id('event_pending'), pg_temp.id('org_a'), pg_temp.id('venue'), 'Pending', 'music', now() + interval '1 day', now() + interval '2 days', 'pending');
insert into public.quests (id, organization_id, city_id, title, status) values
  (pg_temp.id('quest_ok'), pg_temp.id('org_a'), 'pgtap', 'Quest ok', 'approved'),
  (pg_temp.id('quest_pending'), pg_temp.id('org_a'), 'pgtap', 'Quest pending', 'pending');
insert into public.quest_stops (quest_id, venue_id, position) values (pg_temp.id('quest_ok'), pg_temp.id('venue'), 1);
insert into public.rewards (id, organization_id, title, token_cost, status) values
  (pg_temp.id('reward_ok'), pg_temp.id('org_p'), 'Coffee', 10, 'approved'),
  (pg_temp.id('reward_pending'), pg_temp.id('org_p'), 'Cake', 10, 'pending');
insert into public.organization_follows values (pg_temp.id('student2'), pg_temp.id('org_a'), now());
select private.award(pg_temp.id('student2'), 10, 1, 'pgtap:1', 'admin', null, 'test');

-- ------------------------------------------------------------------ anon: nothing at all (28)
set local role anon;
select throws_ok(format('select * from public.%I', t), '42501', null, 'anon cannot read ' || t)
from unnest(array[
  'cities', 'universities', 'university_email_domains', 'profiles', 'user_roles',
  'user_university_memberships', 'organizations', 'organization_members', 'venues', 'venue_secrets',
  'events', 'event_secrets', 'event_rsvps', 'check_ins', 'check_in_attempts', 'rate_limits', 'quests',
  'quest_stops', 'quest_stop_completions', 'quest_completions', 'rewards', 'reward_redemptions',
  'xp_transactions', 'token_transactions', 'organization_follows', 'user_notifications', 'audit_log',
  'student_email_verifications'
]) t;
reset role;

-- ------------------------------------------------------------------ student
set local role authenticated;
select pg_temp.login('student');

select ok((select count(*) from public.cities) > 0, 'student: reads cities');
select throws_ok($$insert into public.cities (id, name, country_code) values ('x', 'X', 'PL')$$, '42501', null, 'student: cannot add a city');
select lives_ok($$select * from public.universities$$, 'student: reads universities');
select throws_ok($$insert into public.universities (id, city_id, name, short_name) values ('x', 'pgtap', 'X', 'X')$$, '42501', null, 'student: cannot add a university');
select lives_ok($$select * from public.university_email_domains$$, 'student: reads university domains');
select throws_ok($$insert into public.university_email_domains (university_id, domain) values ('x', 'x.pl')$$, '42501', null, 'student: cannot add a domain');

select is((select count(*) from public.profiles)::int, 1, 'student: sees only own profile');
select throws_ok($$insert into public.profiles (id) values (gen_random_uuid())$$, '42501', null, 'student: cannot insert a profile');
select lives_ok($$update public.profiles set first_name = 'Ola' where id = auth.uid()$$, 'student: updates own first name');
select is((select count(*) from public.profiles where first_name = 'Ola')::int, 1, 'student: first name changed');
select throws_ok($$delete from public.profiles where id = auth.uid()$$, '42501', null, 'student: cannot delete a profile');

select is((select count(*) from public.user_roles)::int, 1, 'student: sees only own role');
select throws_ok(format($$insert into public.user_roles (user_id, role) values (%L, 'admin')$$, pg_temp.id('student')), '42501', null, 'student: cannot make self admin');

select throws_ok(format($$insert into public.user_university_memberships (user_id, university_id, student_email) values (%L, 'umcs', 'a@umcs.pl')$$, pg_temp.id('student')), '42501', null, 'student: memberships only through set_my_university');

select ok((select count(*) from public.organizations) >= 3, 'student: reads organizations');
select throws_ok($$insert into public.organizations (kind, city_id, name) values ('partner', 'pgtap', 'Mine')$$, '42501', null, 'student: cannot create an organization');
select is((select count(*) from public.organization_members)::int, 0, 'student: sees no organization members');
select throws_ok(format($$insert into public.organization_members values (%L, %L)$$, pg_temp.id('org_a'), pg_temp.id('student')), '42501', null, 'student: cannot join an organization');

select ok((select count(*) from public.venues) > 0, 'student: reads venues');
select throws_ok($$insert into public.venues (city_id, name, short_name, latitude, longitude) values ('pgtap', 'X', 'X', 1, 1)$$, '42501', null, 'student: cannot add a venue');
select throws_ok($$select * from public.venue_secrets$$, '42501', null, 'student: cannot read venue secrets');
select throws_ok($$select * from public.event_secrets$$, '42501', null, 'student: cannot read event secrets');

select is((select count(*) from public.events where id in (pg_temp.id('event_ok'), pg_temp.id('event_pending')))::int, 1, 'student: sees approved events only');
select throws_ok(format($$insert into public.events (organization_id, venue_id, title, category, starts_at, ends_at) values (%L, %L, 'X', 'music', now(), now() + interval '1 hour')$$, pg_temp.id('org_a'), pg_temp.id('venue')), '42501', null, 'student: cannot add events');

select lives_ok(format($$insert into public.event_rsvps (user_id, event_id, status) values (auth.uid(), %L, 'going')$$, pg_temp.id('event_ok')), 'student: RSVPs to an approved event');
select throws_ok(format($$insert into public.event_rsvps (user_id, event_id, status) values (auth.uid(), %L, 'going')$$, pg_temp.id('event_pending')), '42501', null, 'student: cannot RSVP to a pending event');
select throws_ok(format($$insert into public.event_rsvps (user_id, event_id, status) values (%L, %L, 'going')$$, pg_temp.id('student2'), pg_temp.id('event_ok')), '42501', null, 'student: cannot RSVP for someone else');
select is((select going_count from public.events where id = pg_temp.id('event_ok')), 1, 'student: going_count updated by trigger');

select throws_ok(format($$insert into public.check_ins (user_id, venue_id, distance_m, accuracy_m) values (auth.uid(), %L, 0, 0)$$, pg_temp.id('venue')), '42501', null, 'student: cannot insert check-ins');
select throws_ok($$select * from public.check_in_attempts$$, '42501', null, 'student: cannot read check-in attempts');
select throws_ok($$select * from public.rate_limits$$, '42501', null, 'student: cannot read rate limits');

select is((select count(*) from public.quests where id in (pg_temp.id('quest_ok'), pg_temp.id('quest_pending')))::int, 1, 'student: sees approved quests only');
select throws_ok($$insert into public.quests (city_id, title) values ('pgtap', 'X')$$, '42501', null, 'student: cannot add quests');
select is((select count(*) from public.quest_stops where quest_id = pg_temp.id('quest_ok'))::int, 1, 'student: reads stops of approved quests');
select throws_ok(format($$insert into public.quest_stops (quest_id, venue_id, position) values (%L, %L, 2)$$, pg_temp.id('quest_ok'), pg_temp.id('venue')), '42501', null, 'student: cannot add quest stops');
select throws_ok(format($$insert into public.quest_completions (user_id, quest_id) values (auth.uid(), %L)$$, pg_temp.id('quest_ok')), '42501', null, 'student: cannot complete quests directly');
select throws_ok($$insert into public.quest_stop_completions (user_id, quest_stop_id) select auth.uid(), id from public.quest_stops limit 1$$, '42501', null, 'student: cannot complete stops directly');

select is((select count(*) from public.rewards where id in (pg_temp.id('reward_ok'), pg_temp.id('reward_pending')))::int, 1, 'student: sees approved rewards only');
select throws_ok(format($$insert into public.rewards (organization_id, title, token_cost) values (%L, 'X', 1)$$, pg_temp.id('org_p')), '42501', null, 'student: cannot add rewards');
select throws_ok(format($$insert into public.reward_redemptions (user_id, reward_id, organization_id, code, token_cost, expires_at) values (auth.uid(), %L, %L, '123456', 1, now())$$, pg_temp.id('reward_ok'), pg_temp.id('org_p')), '42501', null, 'student: cannot create redemptions directly');

select is((select count(*) from public.xp_transactions)::int, 0, 'student: sees no foreign xp history');
select is((select count(*) from public.token_transactions)::int, 0, 'student: sees no foreign token history');

select lives_ok(format($$insert into public.organization_follows (user_id, organization_id) values (auth.uid(), %L)$$, pg_temp.id('org_a')), 'student: follows an organization');
select throws_ok(format($$insert into public.organization_follows (user_id, organization_id) values (%L, %L)$$, pg_temp.id('student2'), pg_temp.id('org_b')), '42501', null, 'student: cannot follow for someone else');
select is((select count(*) from public.organization_follows)::int, 1, 'student: sees only own follows');

select throws_ok(format($$insert into public.user_notifications (user_id, type) values (auth.uid(), 'followed_organization_event')$$), '42501', null, 'student: cannot create notifications');
select is((select count(*) from public.audit_log)::int, 0, 'student: cannot see the audit log');

-- ------------------------------------------------------------------ student2: own data
select pg_temp.login('student2');
select is((select count(*) from public.xp_transactions)::int, 1, 'student2: sees own xp history');
select is((select count(*) from public.event_rsvps)::int, 0, 'student2: does not see other users RSVPs');

-- ------------------------------------------------------------------ organizer
select pg_temp.login('organizer');
select is((select count(*) from public.events where id = pg_temp.id('event_pending'))::int, 1, 'organizer: sees own pending event');
select is((select count(*) from public.organization_members)::int, 1, 'organizer: sees own organization members');
select lives_ok(format($$insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, status, xp_reward, token_reward) values ('00000000-0000-4000-8000-00000000e001', %L, %L, 'New', 'music', now() + interval '1 day', now() + interval '2 days', 'approved', 500, 100)$$, pg_temp.id('org_a'), pg_temp.id('venue')), 'organizer: submits an event');
select results_eq($$select status::text, xp_reward, token_reward from public.events where id = '00000000-0000-4000-8000-00000000e001'$$,
  $$values ('pending', 50, 5)$$, 'organizer: new event forced to pending with default xp/tokens');
select throws_ok(format($$insert into public.events (organization_id, venue_id, title, category, starts_at, ends_at) values (%L, %L, 'X', 'music', now() + interval '1 day', now() + interval '2 days')$$, pg_temp.id('org_b'), pg_temp.id('venue')), '42501', null, 'organizer: cannot add events for another organization');
select lives_ok(format($$update public.events set title = 'Approved, edited', xp_reward = 400 where id = %L$$, pg_temp.id('event_ok')), 'organizer: edits own approved event');
select results_eq(format($$select status::text, xp_reward from public.events where id = %L$$, pg_temp.id('event_ok')),
  $$values ('pending', 50)$$, 'organizer: edit sends event back to review, xp unchanged');
update public.events set status = 'approved' where id = pg_temp.id('event_pending');
select is((select status::text from public.events where id = pg_temp.id('event_pending')), 'pending', 'organizer: cannot approve own event');
select is((select count(*) from public.check_ins)::int, 0, 'organizer: sees no check-ins of others');
update public.organizations set name = 'Hijacked' where id = pg_temp.id('org_a');
select is((select name from public.organizations where id = pg_temp.id('org_a')), 'Org A', 'organizer: cannot edit the organization record (admin only)');
select is((select count(*) from public.quests where id = pg_temp.id('quest_pending'))::int, 1, 'organizer: sees own pending quest');
select throws_ok(format($$insert into public.rewards (organization_id, title, token_cost) values (%L, 'X', 1)$$, pg_temp.id('org_a')), '42501', null, 'organizer: cannot add rewards (partner role)');

-- ------------------------------------------------------------------ partner
select pg_temp.login('partner');
select is((select count(*) from public.rewards where id = pg_temp.id('reward_pending'))::int, 1, 'partner: sees own pending reward');
select lives_ok(format($$insert into public.rewards (id, organization_id, title, token_cost, redeem_cooldown_days, status) values ('00000000-0000-4000-8000-00000000f001', %L, 'Tea', 5, 0, 'approved')$$, pg_temp.id('org_p')), 'partner: submits a reward');
select results_eq($$select status::text, redeem_cooldown_days from public.rewards where id = '00000000-0000-4000-8000-00000000f001'$$,
  $$values ('pending', 7)$$, 'partner: new reward forced to pending, cooldown stays default');
select is((select count(*) from public.reward_redemptions)::int, 0, 'partner: cannot browse redemptions');
select throws_ok(format($$insert into public.events (organization_id, venue_id, title, category, starts_at, ends_at) values (%L, %L, 'X', 'music', now() + interval '1 day', now() + interval '2 days')$$, pg_temp.id('org_p'), pg_temp.id('venue')), '42501', null, 'partner: cannot add events (organizer role)');

-- ------------------------------------------------------------------ admin
select pg_temp.login('admin');
select ok((select count(*) from public.profiles) >= 5, 'admin: reads all profiles');
select lives_ok(format($$update public.events set status = 'approved' where id = %L$$, pg_temp.id('event_pending')), 'admin: approves an event');
select is((select reviewed_by from public.events where id = pg_temp.id('event_pending')), pg_temp.id('admin'), 'admin: reviewer recorded');
select lives_ok(format($$insert into public.user_roles (user_id, role) values (%L, 'organizer')$$, pg_temp.id('student2')), 'admin: grants a role');
select ok((select count(*) from public.audit_log where table_name = 'user_roles' and actor_id = pg_temp.id('admin')) = 1, 'admin: role change is audited');
select ok((select count(*) from public.audit_log where table_name = 'events') >= 1, 'admin: status changes are audited');
select throws_ok($$select * from public.event_secrets$$, '42501', null, 'admin: secrets are not readable through the API either');

-- ------------------------------------------------------------------ notifications
select pg_temp.login('student2');
select is((select count(*) from public.user_notifications where event_id = pg_temp.id('event_pending'))::int, 1, 'follower notified when an event is approved');
select lives_ok($$update public.user_notifications set read_at = now()$$, 'student2: marks own notification read');
select throws_ok($$update public.user_notifications set payload = '{}'$$, '42501', null, 'student2: cannot edit notification content');
reset role;

select * from finish();
rollback;
