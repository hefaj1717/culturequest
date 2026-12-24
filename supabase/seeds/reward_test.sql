-- Reward redemption test data: the partner café, its barista account and five rewards, plus
-- tokens for student@culturequest.test. Works locally (after `supabase db reset`) and on the
-- hosted DEV project (after seeds/cloud_dev.sql), never production. See docs/CLOUD_DEV.md.
--
-- Local:
--   docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/reward_test.sql
-- Cloud DEV (CQ_TEST_PASSWORD is needed only the first time, to create partner@culturequest.test):
--   docker run --rm -i -e CQ_DEV_DB_URL -e CQ_TEST_PASSWORD -e PGPASSWORD postgres:17-alpine \
--     sh -c 'psql "$CQ_DEV_DB_URL"' < supabase/seeds/reward_test.sql
-- Add `-v reset_cooldown=1` (after psql) to delete the redemptions of student@culturequest.test,
-- so the same reward can be redeemed again at once. It touches no other account.
--
-- Safe to run again: the café, the account and the rewards are upserts (stock is set back to
-- the values below), and the student's tokens are topped up to 120, never beyond. The top-up
-- goes through private.award with 0 XP, so XP and the ranking do not change.

\set ON_ERROR_STOP on
\getenv password CQ_TEST_PASSWORD
\if :{?password}
\else
  \set password ''
\endif

begin;

select set_config('cq.password', :'password', true) is not null as password_read;

do $$
begin
  if not exists (select 1 from auth.users where id = '10000000-0000-4000-8000-000000000001'
                 and email = 'student@culturequest.test') then
    raise exception 'student@culturequest.test is missing: run seed.sql (local) or seeds/cloud_dev.sql (cloud) first';
  end if;
  if not exists (select 1 from auth.users where id = '10000000-0000-4000-8000-000000000004')
     and char_length(current_setting('cq.password')) < 10 then
    raise exception 'partner@culturequest.test does not exist yet: set CQ_TEST_PASSWORD (at least 10 characters)';
  end if;
end;
$$;

-- ------------------------------------------------------------------------------------------
-- The café (made up, the address is deliberately not a real one)
-- ------------------------------------------------------------------------------------------

insert into public.organizations (id, kind, city_id, name, description, address) values
  ('30000000-0000-4000-8000-000000000003', 'partner', 'lublin', 'Kawiarnia Ratuszowa',
   'Kawiarnia partnerska (dane testowe).', 'ul. Przykładowa 1 (adres testowy)')
on conflict (id) do update set name = excluded.name, description = excluded.description,
  address = excluded.address;

-- ------------------------------------------------------------------------------------------
-- Barista account: partner role only (no student role, so it never redeems or ranks)
-- ------------------------------------------------------------------------------------------

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000004',
  'authenticated', 'authenticated', 'partner@culturequest.test',
  extensions.crypt(current_setting('cq.password'), extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object('first_name', 'Piotr', 'last_name', 'Wójcik', 'age_confirmed', 'true'),
  now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.id = '10000000-0000-4000-8000-000000000004'
on conflict (provider_id, provider) do nothing;

update public.profiles
set age_confirmed_at = coalesce(age_confirmed_at, now()),
  onboarding_completed_at = coalesce(onboarding_completed_at, now())
where id = '10000000-0000-4000-8000-000000000004';

insert into public.user_roles (user_id, role) values ('10000000-0000-4000-8000-000000000004', 'partner')
on conflict do nothing;
delete from public.user_roles where user_id = '10000000-0000-4000-8000-000000000004' and role = 'student';

insert into public.organization_members (organization_id, user_id) values
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004')
on conflict do nothing;

-- ------------------------------------------------------------------------------------------
-- Rewards: one per state the app shows
-- ------------------------------------------------------------------------------------------

insert into public.rewards (id, organization_id, title, description, token_cost, stock, redeem_cooldown_days,
  available_days, available_start_time, available_end_time, status) values
  -- affordable, plenty in stock
  ('70000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000003', 'Kawa filtrowana',
   'Duża kawa z przelewu, na miejscu lub na wynos.', 20, 50, 7, null, null, null, 'approved'),
  -- affordable, unlimited
  ('70000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000003', 'Ciasto dnia do kawy',
   'Kawałek ciasta do dowolnej kawy.', 30, null, 7, null, null, null, 'approved'),
  -- too expensive for 120 tokens: "brakuje … żetonów"
  ('70000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 'Kawa i ciasto dla dwóch osób',
   'Dwie kawy i dwa kawałki ciasta.', 150, null, 7, null, null, null, 'approved'),
  -- one item: after one redemption "chwilowo brak"
  ('70000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000003', 'Lemoniada domowa',
   'Ostatnia butelka w lodówce.', 10, 1, 7, null, null, null, 'approved'),
  -- opening hours: weekdays 8:00–11:00 only
  ('70000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000003', 'Śniadanie studenckie',
   'Owsianka i kawa, tylko rano w dni powszednie.', 25, null, 7, '{1,2,3,4,5}', '08:00', '11:00', 'approved')
on conflict (id) do update set title = excluded.title, description = excluded.description,
  token_cost = excluded.token_cost, stock = excluded.stock, redeem_cooldown_days = excluded.redeem_cooldown_days,
  available_from = null, available_until = null, available_days = excluded.available_days,
  available_start_time = excluded.available_start_time, available_end_time = excluded.available_end_time,
  status = 'approved';

-- ------------------------------------------------------------------------------------------
-- Optional: forget the student's redemptions (cooldowns, holds). Only student@culturequest.test.
-- ------------------------------------------------------------------------------------------

\if :{?reset_cooldown}
delete from public.reward_redemptions r
using auth.users u
where r.user_id = u.id and u.id = '10000000-0000-4000-8000-000000000001'
  and u.email = 'student@culturequest.test';
\endif

-- ------------------------------------------------------------------------------------------
-- Tokens: top up to 120 (no XP)
-- ------------------------------------------------------------------------------------------

select private.award(p.id, 0, 120 - p.tokens, 'seed:reward_test:' || gen_random_uuid()::text,
  'admin', null, 'Seed: reward test top-up')
from public.profiles p
where p.id = '10000000-0000-4000-8000-000000000001' and p.tokens < 120;

commit;

select u.email, p.xp, p.tokens,
  (select count(*) from public.reward_redemptions r where r.user_id = p.id) as redemptions
from public.profiles p join auth.users u on u.id = p.id
where p.id = '10000000-0000-4000-8000-000000000001';

select r.title, r.token_cost, r.stock
from public.rewards r
where r.organization_id = '30000000-0000-4000-8000-000000000003'
order by r.token_cost;
