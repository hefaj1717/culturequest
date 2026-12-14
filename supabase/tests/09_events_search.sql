-- pgTAP: event list search and filters (0003). Run: supabase test db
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

-- Keys of the fixture events search_events() returns for the given arguments, in its order.
create function pg_temp.hits(p_args text) returns text language plpgsql as $$
declare
  v_result text;
begin
  execute format(
    'select coalesce(string_agg(fx.k, '','' order by s.starts_at, s.id), '''')
     from public.search_events(%s) s join fx on fx.id = s.id', p_args)
  into v_result;
  return v_result;
end;
$$;

select plan(23);

select pg_temp.new_user('student', '{student}');
select pg_temp.new_user('student2', '{student}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
insert into fx values
  ('org', gen_random_uuid()), ('org_slask', gen_random_uuid()),
  ('hall', gen_random_uuid()), ('hall_zolta', gen_random_uuid()),
  ('live', gen_random_uuid()), ('title', gen_random_uuid()), ('en', gen_random_uuid()),
  ('ended', gen_random_uuid()), ('far', gen_random_uuid()), ('pending', gen_random_uuid()),
  ('by_venue', gen_random_uuid()), ('by_org', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values
  (pg_temp.id('org'), 'institution', 'pgtap', 'Zwykła Instytucja'),
  (pg_temp.id('org_slask'), 'institution', 'pgtap', 'Fundacja Pgtapo Śląsk');
insert into public.venues (id, city_id, name, short_name, latitude, longitude) values
  (pg_temp.id('hall'), 'pgtap', 'Zwykła Sala', 'Sala', 51.0, 22.0),
  (pg_temp.id('hall_zolta'), 'pgtap', 'Scena Pgtapv Żółta', 'Żółta', 51.0, 22.0);
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at,
  is_free, price_pln, languages, status) values
  (pg_temp.id('live'), pg_temp.id('org'), pg_temp.id('hall'), 'Wystawa pgtapx', 'exhibition',
    now() - interval '1 hour', now() + interval '1 hour', true, null, '{pl}', 'approved'),
  (pg_temp.id('title'), pg_temp.id('org'), pg_temp.id('hall'), 'Koncert PGTAPX w Łodzi', 'music',
    now() + interval '1 day', now() + interval '1 day 2 hours', true, null, '{pl}', 'approved'),
  (pg_temp.id('en'), pg_temp.id('org'), pg_temp.id('hall'), 'Spacer pgtapx', 'walk',
    now() + interval '2 days', now() + interval '2 days 2 hours', false, 20, '{en,pl}', 'approved'),
  (pg_temp.id('ended'), pg_temp.id('org'), pg_temp.id('hall'), 'Było pgtapx', 'music',
    now() - interval '3 hours', now() - interval '1 hour', true, null, '{pl}', 'approved'),
  (pg_temp.id('far'), pg_temp.id('org'), pg_temp.id('hall'), 'Daleko pgtapx', 'music',
    now() + interval '40 days', now() + interval '40 days 2 hours', true, null, '{pl}', 'approved'),
  (pg_temp.id('pending'), pg_temp.id('org'), pg_temp.id('hall'), 'Czeka pgtapx', 'music',
    now() + interval '1 day', now() + interval '1 day 2 hours', true, null, '{pl}', 'pending'),
  (pg_temp.id('by_venue'), pg_temp.id('org'), pg_temp.id('hall_zolta'), 'Inny tytuł', 'film',
    now() + interval '3 days', now() + interval '3 days 2 hours', true, null, '{pl}', 'approved'),
  (pg_temp.id('by_org'), pg_temp.id('org_slask'), pg_temp.id('hall'), 'Jeszcze inny tytuł', 'film',
    now() + interval '3 days', now() + interval '3 days 2 hours', true, null, '{pl}', 'approved');
-- Student RSVPs to "title" and has checked in at "live".
insert into public.event_rsvps (user_id, event_id, status) values
  (pg_temp.id('student'), pg_temp.id('title'), 'going');
insert into public.check_ins (user_id, event_id, venue_id, distance_m, accuracy_m) values
  (pg_temp.id('student'), pg_temp.id('live'), pg_temp.id('hall'), 20, 10);

set local role authenticated;
select pg_temp.login('student');

select is(pg_temp.hits($$p_query => 'pgtapx'$$), 'live,title,en',
  'approved, not ended, within 30 days, ordered by start (no pending, ended or far events)');
select is(pg_temp.hits($$p_query => '  KONCERT pgtapx w lodzi '$$), 'title',
  'search ignores case, Polish diacritics and surrounding spaces');
select is(pg_temp.hits($$p_query => 'pgtapv zolta'$$), 'by_venue', 'search matches the venue name');
select is(pg_temp.hits($$p_query => 'PGTAPO slask'$$), 'by_org', 'search matches the organizer name');
select is((select count(*)::int from public.search_events(p_query => '%')), 0,
  'LIKE wildcards in the query are taken literally');
select is(pg_temp.hits($$p_query => 'pgtapx', p_categories => '{walk,film}'$$), 'en', 'category filter');
select is(pg_temp.hits($$p_query => 'pgtapx', p_categories => '{}'$$), 'live,title,en',
  'an empty category list means all categories');
select is(pg_temp.hits($$p_query => 'pgtapx', p_free_only => true$$), 'live,title', 'free only');
select is(pg_temp.hits($$p_query => 'pgtapx', p_language => 'en'$$), 'en', 'held in English');
select is(pg_temp.hits($$p_query => 'pgtapx', p_from => now(), p_to => now() + interval '12 hours'$$),
  'live', 'day range keeps an event that is running now');
select is(pg_temp.hits($$p_query => 'pgtapx', p_from => now() + interval '1 day 1 hour', p_to => now() + interval '3 days'$$),
  'title,en', 'day range keeps every event that overlaps it');
select is(pg_temp.hits($$p_query => 'pgtapx', p_limit => 2$$), 'live,title', 'page size');
select is(pg_temp.hits(format($$p_query => 'pgtapx', p_limit => 2, p_after_starts_at => %L, p_after_id => %L$$,
    (select starts_at from public.events where id = pg_temp.id('title')), pg_temp.id('title'))),
  'en', 'the cursor continues after the last row of the previous page');
select is((select count(*)::int from public.search_events(p_query => 'pgtapx', p_limit => 0)), 1,
  'page size is at least 1');
select is((select array_agg(s.id order by s.starts_at) from public.search_events(p_query => 'pgtapx') s where s.is_going),
  array[pg_temp.id('title')], 'is_going marks the user''s own RSVP');
select is((select has_checked_in from public.get_event(pg_temp.id('live'))), true,
  'get_event: has_checked_in marks the user''s own check-in');

select results_eq(
  format($$select title, is_going, has_checked_in from public.get_event(%L)$$, pg_temp.id('title')),
  $$values ('Koncert PGTAPX w Łodzi'::text, true, false)$$, 'get_event: one event with the user''s RSVP');
select is((select count(*)::int from public.get_event(pg_temp.id('ended'))), 1,
  'get_event: an ended event stays readable');
select is((select count(*)::int from public.get_event(pg_temp.id('pending'))), 0,
  'get_event: a pending event is not visible to a student');

select pg_temp.login('student2');
select is((select count(*)::int from public.search_events(p_query => 'pgtapx') s where s.is_going), 0,
  'another user does not see someone else''s RSVP');
select is((select has_checked_in from public.get_event(pg_temp.id('live'))), false,
  'get_event: another user does not see someone else''s check-in');

reset role;
set local role anon;
select throws_ok($$select * from public.search_events()$$, '42501', null, 'anon cannot search events');
select throws_ok(format($$select * from public.get_event(%L)$$, pg_temp.id('title')), '42501', null,
  'anon cannot read an event');

reset role;
select * from finish();
rollback;
