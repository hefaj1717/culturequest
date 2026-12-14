-- pgTAP: "Wybieram się" (event_rsvps) and the going_count trigger. Run: supabase test db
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

select plan(10);

select pg_temp.new_user('ola', '{student}');
select pg_temp.new_user('kuba', '{student}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
insert into fx values ('org', gen_random_uuid()), ('hall', gen_random_uuid()),
  ('soon', gen_random_uuid()), ('ended', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values (pg_temp.id('org'), 'institution', 'pgtap', 'Org');
insert into public.venues (id, city_id, name, short_name, latitude, longitude)
  values (pg_temp.id('hall'), 'pgtap', 'Sala', 'Sala', 51.0, 22.0);
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, status) values
  (pg_temp.id('soon'), pg_temp.id('org'), pg_temp.id('hall'), 'Wkrótce', 'music',
    now() + interval '1 day', now() + interval '1 day 2 hours', 'approved'),
  (pg_temp.id('ended'), pg_temp.id('org'), pg_temp.id('hall'), 'Było', 'music',
    now() - interval '3 hours', now() - interval '1 hour', 'approved');

create function pg_temp.going(p_event text) returns int language sql as $$
  select going_count from public.events where id = pg_temp.id(p_event)
$$;

set local role authenticated;

select pg_temp.login('ola');
insert into public.event_rsvps (user_id, event_id, status) values (auth.uid(), pg_temp.id('soon'), 'going');
select is(pg_temp.going('soon'), 1, 'going_count counts a new "Wybieram się"');

select pg_temp.login('kuba');
insert into public.event_rsvps (user_id, event_id, status) values (auth.uid(), pg_temp.id('soon'), 'interested');
select is(pg_temp.going('soon'), 1, 'an "interested" row does not count as going');
update public.event_rsvps set status = 'going' where event_id = pg_temp.id('soon') and user_id = auth.uid();
select is(pg_temp.going('soon'), 2, 'switching to going (the app''s update after a conflict) counts');

select throws_ok(
  format($$insert into public.event_rsvps (user_id, event_id, status) values (auth.uid(), %L, 'going')$$, pg_temp.id('ended')),
  '42501', null, 'cannot say "Wybieram się" to an event that has ended');
select throws_ok(
  format($$insert into public.event_rsvps (user_id, event_id, status) values (%L, %L, 'going')$$, pg_temp.id('ola'), pg_temp.id('soon')),
  '42501', null, 'cannot RSVP in someone else''s name');

delete from public.event_rsvps where event_id = pg_temp.id('soon') and user_id = pg_temp.id('ola');
select is(pg_temp.going('soon'), 2, 'cannot remove someone else''s RSVP');
update public.event_rsvps set status = 'interested' where event_id = pg_temp.id('soon') and user_id = pg_temp.id('ola');
select is(pg_temp.going('soon'), 2, 'cannot change someone else''s RSVP');

update public.events set going_count = 500 where id = pg_temp.id('soon');
select is(pg_temp.going('soon'), 2, 'a student cannot set going_count by hand');

select pg_temp.login('ola');
delete from public.event_rsvps where event_id = pg_temp.id('soon') and user_id = auth.uid();
select is(pg_temp.going('soon'), 1, 'taking back "Wybieram się" counts down');
select is((select count(*)::int from public.event_rsvps), 0, 'a student sees only own RSVPs (none left)');

reset role;
select * from finish();
rollback;
