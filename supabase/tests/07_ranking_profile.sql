-- pgTAP: ranking profile. Run: supabase test db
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

select plan(18);

-- levels: 0 / 100 / 300 / 700 / 1500
select results_eq($$select * from private.level_for_xp(0)$$, $$values (1, 0, 100)$$, 'level 1 at 0 xp');
select results_eq($$select * from private.level_for_xp(99)$$, $$values (1, 0, 100)$$, 'level 1 at 99 xp');
select results_eq($$select * from private.level_for_xp(100)$$, $$values (2, 100, 300)$$, 'level 2 at 100 xp');
select results_eq($$select * from private.level_for_xp(1499)$$, $$values (4, 700, 1500)$$, 'level 4 at 1499 xp');
select results_eq($$select * from private.level_for_xp(1500)$$, $$values (5, 1500, null::int)$$, 'level 5 (top) at 1500 xp');

-- ranking fixtures in a separate city: uni A has 5 active students, uni B only 4
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
insert into public.universities (id, city_id, name, short_name) values
  ('pgtap-a', 'pgtap', 'Uniwersytet A', 'A'), ('pgtap-b', 'pgtap', 'Uniwersytet B', 'B');
select pg_temp.new_user('a' || n, '{student}') from generate_series(1, 6) n;
select pg_temp.new_user('b' || n, '{student}') from generate_series(1, 4) n;
update public.profiles set city_id = 'pgtap' where id in (select id from fx);
insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at)
select id, case when k like 'a%' then 'pgtap-a' else 'pgtap-b' end, k || '@x.pl', 'verified', now() from fx;

create function pg_temp.xp(p_key text, p_amount int, p_at timestamptz) returns void language sql as $$
  insert into public.xp_transactions (user_id, amount, balance_after, source_key, source_type, reason, created_at)
  values (pg_temp.id(p_key), p_amount, p_amount, gen_random_uuid()::text, 'admin', 'test', p_at)
$$;
create temp table bounds as select
  date_trunc('month', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw' as month_start;
-- a1..a5: 100, 200, 300, 400, 500 this month -> average 300
select pg_temp.xp('a' || n, n * 100, now()) from generate_series(1, 5) n;
-- a1 also earned 10 one minute after midnight Warsaw time on the 1st (still this month,
-- but in the previous month in UTC) -> counts
select pg_temp.xp('a1', 10, (select month_start + interval '1 minute' from bounds));
-- a6 earned only one minute before the month began (Warsaw) -> not active this month
select pg_temp.xp('a6', 1000, (select month_start - interval '1 minute' from bounds));
select pg_temp.xp('b' || n, 1000, now()) from generate_series(1, 4) n;

set local role authenticated;
select pg_temp.login('a1');
select results_eq($$select university_id, rank, avg_xp, active_students, is_mine from public.university_ranking('month')$$,
  $$values ('pgtap-a'::text, 1, 302, 5, true)$$,
  'month ranking: Warsaw month boundaries, average per active student, uni B (4 active) hidden');
select results_eq($$select university_id, active_students from public.university_ranking('year')$$,
  $$select 'pgtap-a'::text, case when extract(month from now() at time zone 'Europe/Warsaw') = 1 then 5 else 6 end$$,
  'year ranking counts the previous month too');
select throws_ok($$select * from public.university_ranking('week')$$, '22023', null, 'unknown period rejected');

select pg_temp.login('b1');
select is((select is_mine from public.university_ranking('month')), false, 'is_mine false for another university');
select is((select count(*)::int from public.university_ranking('month') where university_id = 'pgtap-b'), 0,
  'a member of a university below the threshold does not see it (no student count)');
select is((select count(*)::int from public.user_university_memberships where university_id = 'pgtap-b'), 1,
  'memberships of a university cannot be counted: only the own row is visible');

reset role;
set local role anon;
select throws_ok($$select * from public.university_ranking('month')$$, '42501', null, 'anon cannot read the ranking');
reset role;

-- profile
update public.profiles set xp = 720 where id = pg_temp.id('b2');
set local role authenticated;
select pg_temp.login('b2');
select results_eq($$select first_name, university_id, total_xp, level, level_xp_start, next_level_xp from public.get_my_profile()$$,
  $$values ('b2'::text, 'pgtap-b'::text, 720, 4, 700, 1500)$$, 'get_my_profile: university and level');
select is((select count(*) from public.get_my_profile())::int, 1, 'get_my_profile returns only the caller');

-- places-search quota: 30 per minute
select is((select count(*) from generate_series(1, 30) where public.consume_places_search_quota())::int, 30, '30 place searches allowed');
select is(public.consume_places_search_quota(), false, '31st place search within a minute refused');
reset role;
set local role anon;
select throws_ok($$select public.consume_places_search_quota()$$, '42501', null, 'anon cannot use places search');
reset role;
select is((select count(*) from public.rate_limits where user_id = pg_temp.id('b2'))::int, 1, 'quota kept in one bucket');

select * from finish();
rollback;
