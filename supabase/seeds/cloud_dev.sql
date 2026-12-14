-- Reference data and test accounts for the hosted DEV project (culturequest-dev), never
-- production. Not seed.sql: no made-up events, café or ranking students. See docs/CLOUD_DEV.md.
--
--   docker run --rm -i -e CQ_DEV_DB_URL -e CQ_TEST_PASSWORD postgres:17-alpine \
--     sh -c 'psql "$CQ_DEV_DB_URL"' < supabase/seeds/cloud_dev.sql
--
-- The test password comes from the CQ_TEST_PASSWORD environment variable (\getenv, psql 15+):
-- it is never stored here nor passed on a command line. Safe to run again: every insert is an
-- upsert, nothing is duplicated, venue coordinates and the password are brought up to date.
-- Venues and universities mirror seed.sql (same ids): keep them in step.

\set ON_ERROR_STOP on
\getenv password CQ_TEST_PASSWORD
\if :{?password}
\else
  \echo 'Set CQ_TEST_PASSWORD (at least 10 characters) and pass it to the container with -e.'
  \quit
\endif

begin;

select set_config('cq.password', :'password', true) is not null as password_set;

do $$
begin
  if char_length(current_setting('cq.password')) < 10 then
    raise exception 'CQ_TEST_PASSWORD must have at least 10 characters';
  end if;
end;
$$;

-- ------------------------------------------------------------------------------------------
-- Universities (real) and the e-mail domains that verify students at once
-- ------------------------------------------------------------------------------------------

insert into public.universities (id, city_id, name, short_name) values
  ('umcs', 'lublin', 'Uniwersytet Marii Curie-Skłodowskiej', 'UMCS'),
  ('kul', 'lublin', 'Katolicki Uniwersytet Lubelski Jana Pawła II', 'KUL'),
  ('pollub', 'lublin', 'Politechnika Lubelska', 'Politechnika')
on conflict (id) do update set name = excluded.name, short_name = excluded.short_name;

insert into public.university_email_domains (university_id, domain) values
  ('umcs', 'umcs.pl'),
  ('umcs', 'umcs.lublin.pl'),
  ('kul', 'kul.pl'),
  ('pollub', 'pollub.pl'),
  ('pollub', 'pollub.edu.pl')
on conflict do nothing;

-- ------------------------------------------------------------------------------------------
-- Institutions and venues (real places; coordinates at the main entrance, from OpenStreetMap)
-- ------------------------------------------------------------------------------------------

insert into public.organizations (id, kind, city_id, name, description, website_url) values
  ('30000000-0000-4000-8000-000000000001', 'institution', 'lublin', 'Centrum Spotkania Kultur w Lublinie',
   'Teatr, koncerty, kino i wystawy przy placu Teatralnym.', 'https://spotkaniakultur.com'),
  ('30000000-0000-4000-8000-000000000002', 'institution', 'lublin', 'Ośrodek „Brama Grodzka – Teatr NN”',
   'Pamięć miejsca, spacery po Starym Mieście i historia Lublina wielu kultur.', 'https://teatrnn.pl')
on conflict (id) do update set name = excluded.name, description = excluded.description,
  website_url = excluded.website_url;

insert into public.venues (id, city_id, organization_id, name, short_name, address, latitude, longitude) values
  ('40000000-0000-4000-8000-000000000001', 'lublin', '30000000-0000-4000-8000-000000000001',
   'Centrum Spotkania Kultur', 'CSK', 'plac Teatralny 1', 51.2465094, 22.5481647),
  ('40000000-0000-4000-8000-000000000002', 'lublin', null,
   'Teatr im. Juliusza Osterwy', 'Teatr Osterwy', 'ul. Narutowicza 17', 51.2462532, 22.5618261),
  ('40000000-0000-4000-8000-000000000003', 'lublin', null,
   'Teatr Stary', 'Teatr Stary', 'ul. Jezuicka 18', 51.247426, 22.5691848),
  ('40000000-0000-4000-8000-000000000004', 'lublin', null,
   'Centrum Kultury w Lublinie', 'Centrum Kultury', 'ul. Peowiaków 12', 51.2462792, 22.5580074),
  ('40000000-0000-4000-8000-000000000005', 'lublin', '30000000-0000-4000-8000-000000000002',
   'Brama Grodzka – Teatr NN', 'Teatr NN', 'ul. Grodzka 21', 51.2495715, 22.5698906),
  ('40000000-0000-4000-8000-000000000006', 'lublin', null,
   'Zamek Lubelski', 'Zamek', 'ul. Zamkowa 9', 51.2505233, 22.5716196),
  ('40000000-0000-4000-8000-000000000007', 'lublin', null,
   'Filharmonia Lubelska', 'Filharmonia', 'ul. Marii Curie-Skłodowskiej 5', 51.2461255, 22.5486612),
  ('40000000-0000-4000-8000-000000000008', 'lublin', '30000000-0000-4000-8000-000000000002',
   'Trybunał Koronny', 'Trybunał', 'Rynek 1', 51.2477418, 22.5678584),
  ('40000000-0000-4000-8000-000000000009', 'lublin', '30000000-0000-4000-8000-000000000002',
   'Brama Krakowska', 'Brama Krakowska', 'plac Władysława Łokietka 3', 51.2475224, 22.5665315),
  ('40000000-0000-4000-8000-000000000010', 'lublin', null,
   'Akademickie Centrum Kultury UMCS „Chatka Żaka”', 'Chatka Żaka', 'ul. Radziszewskiego 16', 51.245201, 22.5377534)
on conflict (id) do update set name = excluded.name, short_name = excluded.short_name,
  address = excluded.address, latitude = excluded.latitude, longitude = excluded.longitude;

-- ------------------------------------------------------------------------------------------
-- Test accounts: confirmed e-mail, onboarding done. Profiles and the student role come from
-- the handle_new_user trigger; other roles only from user_roles (never user_metadata).
-- ------------------------------------------------------------------------------------------

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt(current_setting('cq.password'), extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object('first_name', u.first_name, 'last_name', u.last_name, 'age_confirmed', 'true'),
  now(), now(), '', '', '', ''
from (values
  ('10000000-0000-4000-8000-000000000001'::uuid, 'student@culturequest.test', 'Ola', 'Nowak'),
  ('10000000-0000-4000-8000-000000000003', 'organizer@culturequest.test', 'Marta', 'Kowalczyk'),
  ('10000000-0000-4000-8000-000000000005', 'admin@culturequest.test', 'Anna', 'Lis')
) as u (id, email, first_name, last_name)
on conflict (id) do update set encrypted_password = excluded.encrypted_password, updated_at = now();

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email in ('student@culturequest.test', 'organizer@culturequest.test', 'admin@culturequest.test')
on conflict (provider_id, provider) do nothing;

update public.profiles
set age_confirmed_at = coalesce(age_confirmed_at, now()),
  onboarding_completed_at = coalesce(onboarding_completed_at, now())
where id in ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003',
             '10000000-0000-4000-8000-000000000005');

insert into public.user_roles (user_id, role) values
  ('10000000-0000-4000-8000-000000000003', 'organizer'),
  ('10000000-0000-4000-8000-000000000005', 'admin')
on conflict do nothing;

insert into public.organization_members (organization_id, user_id) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003')
on conflict do nothing;

insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at)
values ('10000000-0000-4000-8000-000000000001', 'umcs', 'ola.nowak@umcs.pl', 'verified', now())
on conflict (user_id) do nothing;

commit;

select u.email, string_agg(r.role::text, ', ' order by r.role) as roles
from auth.users u join public.user_roles r on r.user_id = u.id
where u.email in ('student@culturequest.test', 'organizer@culturequest.test', 'admin@culturequest.test')
group by u.email order by u.email;
