-- University ranking test data: 21 students with XP this month, so that three universities
-- are above the threshold of private.ranking_min_active_students() (5) and one is below it.
-- Works locally (after `supabase db reset`) and on the hosted DEV project (after
-- seeds/cloud_dev.sql), never production. See docs/CLOUD_DEV.md.
--
--   UMCS 7 · KUL 6 · Politechnika 5 · Uniwersytet Przyrodniczy 3 (below the threshold: hidden)
--
-- Local:
--   docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/ranking_test.sql
-- Cloud DEV:
--   docker run --rm -i -e CQ_DEV_DB_URL -e PGPASSWORD postgres:17-alpine \
--     sh -c 'psql "$CQ_DEV_DB_URL"' < supabase/seeds/ranking_test.sql
-- Add `-v remove=1` (after psql) to delete these accounts (and Uniwersytet Przyrodniczy, if
-- nobody else uses it). Nothing else is touched.
--
-- Accounts: ranking-test-NN@culturequest.test, ids 21000000-0000-4000-8000-0000000000NN.
-- They have no password, so nobody can sign in to them. Safe to run again: accounts and
-- memberships are upserts and the XP is awarded once per month (source key
-- `ranking_test:YYYY-MM`). Run it again in a new month to fill that month too.

\set ON_ERROR_STOP on
\if :{?remove}
\else
  \set remove 0
\endif

begin;

select set_config('cq.remove', :'remove', true) is not null as mode_read;

do $$
begin
  if not exists (select 1 from public.universities where id in ('umcs', 'kul', 'pollub')
                 having count(*) = 3) then
    raise exception 'universities umcs, kul, pollub are missing: run seed.sql (local) or seeds/cloud_dev.sql (cloud) first';
  end if;
end;
$$;

-- ------------------------------------------------------------------------------------------
-- Removal
-- ------------------------------------------------------------------------------------------

do $$
begin
  if current_setting('cq.remove') <> '1' then
    return;
  end if;
  delete from auth.users
  where id::text like '21000000-0000-4000-8000-0000000000%'
    and email like 'ranking-test-%@culturequest.test';
  delete from public.universities u
  where u.id = 'up'
    and not exists (select 1 from public.user_university_memberships m where m.university_id = u.id)
    and not exists (select 1 from public.university_email_domains d where d.university_id = u.id);
  raise notice 'ranking test accounts removed';
end;
$$;

-- ------------------------------------------------------------------------------------------
-- The fourth university (real name; no e-mail domain, so nobody can join it by mistake)
-- ------------------------------------------------------------------------------------------

insert into public.universities (id, city_id, name, short_name)
select 'up', 'lublin', 'Uniwersytet Przyrodniczy w Lublinie', 'UP'
where current_setting('cq.remove') <> '1'
on conflict (id) do nothing;

-- ------------------------------------------------------------------------------------------
-- Accounts (no password), memberships and this month's XP
-- ------------------------------------------------------------------------------------------

create temporary table ranking_test_students on commit drop as
select ('21000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid as id,
  'ranking-test-' || lpad(n::text, 2, '0') || '@culturequest.test' as email,
  n,
  case when n <= 7 then 'umcs' when n <= 13 then 'kul' when n <= 18 then 'pollub' else 'up' end
    as university_id,
  (array['Zuzanna', 'Jakub', 'Maja', 'Szymon', 'Lena', 'Antoni', 'Hanna', 'Filip', 'Julia',
         'Wojciech', 'Zofia', 'Mikołaj', 'Alicja', 'Kacper', 'Natalia', 'Stanisław', 'Wiktoria',
         'Jan', 'Oliwia', 'Ignacy', 'Łucja'])[n] as first_name,
  'Testowa' as last_name
from generate_series(1, 21) n
where current_setting('cq.remove') <> '1';

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', s.id, 'authenticated', 'authenticated', s.email,
  '', now(), '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object('first_name', s.first_name, 'last_name', s.last_name),
  now(), now(), '', '', '', ''
from ranking_test_students s
on conflict (id) do nothing;

insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at)
select s.id, s.university_id, 'ranking-test-' || lpad(s.n::text, 2, '0') || '@' || s.university_id || '.test',
  'verified', now()
from ranking_test_students s
on conflict (user_id) do update set university_id = excluded.university_id,
  status = 'verified', verified_at = coalesce(public.user_university_memberships.verified_at, now());

-- Different averages per university, so the order is clear: KUL > UMCS > Politechnika.
select private.award(s.id,
  case s.university_id when 'kul' then 180 when 'umcs' then 140 when 'pollub' then 90 else 400 end
    + (s.n * 7) % 30,
  0,
  'ranking_test:' || to_char(now() at time zone 'Europe/Warsaw', 'YYYY-MM'),
  'admin', null, 'Ranking test data')
from ranking_test_students s;

commit;

select u.short_name, count(*) filter (where m.user_id::text like '21000000-%') as test_students
from public.universities u
left join public.user_university_memberships m on m.university_id = u.id and m.status = 'verified'
group by u.short_name order by u.short_name;
