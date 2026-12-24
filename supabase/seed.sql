-- Local development data only (`supabase db reset`). Never run against a hosted project.
-- Venues are real places in Lublin. Coordinates: the main entrance from OpenStreetMap where it
-- is mapped, otherwise the building (December 2026; check-in accepts 150 m). Same values in
-- seeds/cloud_dev.sql: keep them in step. Events, the partner café and people are made up.
--
-- Test accounts (password for all: culturequest-dev):
--   student@culturequest.test    student, UMCS (verified), has tokens
--   student2@culturequest.test   student, KUL (verified)
--   organizer@culturequest.test  organizer, member of Centrum Spotkania Kultur
--   partner@culturequest.test    partner, member of Kawiarnia Ratuszowa
--   admin@culturequest.test      admin

-- ------------------------------------------------------------------------------------------
-- Users (profiles and the student role come from the handle_new_user trigger)
-- ------------------------------------------------------------------------------------------

-- The CLI prepares the whole file before running it, so the user list is a CTE, not a table.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
with seed_users (id, email, first_name, last_name) as (
  values
    ('10000000-0000-4000-8000-000000000001'::uuid, 'student@culturequest.test', 'Ola', 'Nowak'),
    ('10000000-0000-4000-8000-000000000002', 'student2@culturequest.test', 'Kuba', 'Zieliński'),
    ('10000000-0000-4000-8000-000000000003', 'organizer@culturequest.test', 'Marta', 'Kowalczyk'),
    ('10000000-0000-4000-8000-000000000004', 'partner@culturequest.test', 'Piotr', 'Wójcik'),
    ('10000000-0000-4000-8000-000000000005', 'admin@culturequest.test', 'Anna', 'Lis')
  -- Students who make the university ranking non-empty (UMCS 6, KUL 5, Politechnika 4).
  union all
  select ('20000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid,
    'ranking' || lpad(n::text, 2, '0') || '@culturequest.test',
    (array['Zuzanna', 'Jakub', 'Maja', 'Szymon', 'Lena', 'Antoni', 'Hanna', 'Filip',
           'Julia', 'Wojciech', 'Zofia', 'Mikołaj', 'Alicja', 'Kacper', 'Natalia'])[n],
    (array['Wiśniewska', 'Kamiński', 'Lewandowska', 'Dąbrowski', 'Szymańska', 'Woźniak', 'Kozłowska',
           'Jankowski', 'Mazur', 'Krawczyk', 'Piotrowska', 'Grabowski', 'Pawłowska', 'Michalski', 'Król'])[n]
  from generate_series(1, 15) n
)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('culturequest-dev', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object('first_name', u.first_name, 'last_name', u.last_name),
  now(), now(), '', '', '', ''
from seed_users u;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email like '%@culturequest.test';

insert into public.user_roles (user_id, role) values
  ('10000000-0000-4000-8000-000000000003', 'organizer'),
  ('10000000-0000-4000-8000-000000000004', 'partner'),
  ('10000000-0000-4000-8000-000000000005', 'admin');

-- ------------------------------------------------------------------------------------------
-- Universities
-- ------------------------------------------------------------------------------------------

insert into public.universities (id, city_id, name, short_name) values
  ('umcs', 'lublin', 'Uniwersytet Marii Curie-Skłodowskiej', 'UMCS'),
  ('kul', 'lublin', 'Katolicki Uniwersytet Lubelski Jana Pawła II', 'KUL'),
  ('pollub', 'lublin', 'Politechnika Lubelska', 'Politechnika');

insert into public.university_email_domains (university_id, domain) values
  ('umcs', 'umcs.pl'),
  ('umcs', 'umcs.lublin.pl'),
  ('kul', 'kul.pl'),
  ('pollub', 'pollub.pl'),
  ('pollub', 'pollub.edu.pl');

insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at) values
  ('10000000-0000-4000-8000-000000000001', 'umcs', 'ola.nowak@umcs.pl', 'verified', now()),
  ('10000000-0000-4000-8000-000000000002', 'kul', 'kuba.zielinski@kul.pl', 'verified', now());

insert into public.user_university_memberships (user_id, university_id, student_email, status, verified_at)
select u.id,
  case when n <= 6 then 'umcs' when n <= 11 then 'kul' else 'pollub' end,
  'ranking' || lpad(n::text, 2, '0') || '@' ||
    case when n <= 6 then 'umcs.pl' when n <= 11 then 'kul.pl' else 'pollub.edu.pl' end,
  'verified', now()
from generate_series(1, 15) n
join auth.users u on u.id = ('20000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid;

-- ------------------------------------------------------------------------------------------
-- Organizations and venues
-- ------------------------------------------------------------------------------------------

insert into public.organizations (id, kind, city_id, name, description, website_url, address) values
  ('30000000-0000-4000-8000-000000000001', 'institution', 'lublin', 'Centrum Spotkania Kultur w Lublinie',
   'Teatr, koncerty, kino i wystawy przy placu Teatralnym.', 'https://spotkaniakultur.com', null),
  ('30000000-0000-4000-8000-000000000002', 'institution', 'lublin', 'Ośrodek „Brama Grodzka – Teatr NN”',
   'Pamięć miejsca, spacery po Starym Mieście i historia Lublina wielu kultur.', 'https://teatrnn.pl', null),
  -- Made-up café: the address is deliberately not a real one.
  ('30000000-0000-4000-8000-000000000003', 'partner', 'lublin', 'Kawiarnia Ratuszowa',
   'Kawiarnia partnerska (dane testowe).', null, 'ul. Przykładowa 1 (adres testowy)');

insert into public.organization_members (organization_id, user_id) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004');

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
   'Akademickie Centrum Kultury UMCS „Chatka Żaka”', 'Chatka Żaka', 'ul. Radziszewskiego 16', 51.245201, 22.5377534);

-- ------------------------------------------------------------------------------------------
-- Events, relative to the moment of the reset so "today" always has something on.
-- ------------------------------------------------------------------------------------------

insert into public.events (id, organization_id, venue_id, title, description, category, starts_at, ends_at,
  is_free, price_pln, languages, xp_reward, token_reward, status) values
  ('50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000001', 'Jam session w foyer',
   'Otwarta scena dla muzyków jazzowych. Przynieś instrument albo po prostu posłuchaj.',
   'music', now() - interval '30 minutes', now() + interval '2 hours', true, null, '{}', 50, 5, 'approved'),
  ('50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002',
   '40000000-0000-4000-8000-000000000005', 'Spacer: Lublin wielu kultur',
   'Dwie godziny po Starym Mieście i dawnej dzielnicy żydowskiej z przewodnikiem.',
   'walk', now() + interval '3 hours', now() + interval '5 hours', true, null, '{pl,en}', 60, 5, 'approved'),
  ('50000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000002', 'Wesele – próba otwarta',
   'Zobacz, jak powstaje spektakl. Po próbie rozmowa z reżyserką.',
   'theatre', now() + interval '1 day', now() + interval '1 day 3 hours', false, 25.00, '{pl}', 80, 8, 'approved'),
  ('50000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000004', 'Plakat lubelski 1970–1990',
   'Wystawa plakatów teatralnych i filmowych z lubelskich zbiorów.',
   'exhibition', now() - interval '2 hours', now() + interval '6 hours', true, null, '{pl,en}', 40, 4, 'approved'),
  ('50000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000010', 'Kino studyjne: polska klasyka',
   'Seans z krótkim wstępem filmoznawcy.',
   'film', now() + interval '2 days', now() + interval '2 days 2 hours', false, 15.00, '{pl}', 50, 5, 'approved'),
  ('50000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000002',
   '40000000-0000-4000-8000-000000000003', 'Warsztaty linorytu',
   'Wytniesz i odbijesz własną matrycę. Materiały na miejscu.',
   'workshop', now() + interval '3 days', now() + interval '3 days 3 hours', false, 30.00, '{pl}', 70, 7, 'approved'),
  ('50000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000007', 'Koncert kameralny: Chopin i Szymanowski',
   'Kwartet smyczkowy i fortepian.',
   'music', now() - interval '2 days', now() - interval '2 days' + interval '2 hours', false, 40.00, '{}', 60, 6, 'approved'),
  ('50000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000001', 'Noc w teatrze (czeka na akceptację)',
   'Wydarzenie zgłoszone przez organizatora, jeszcze niezatwierdzone.',
   'theatre', now() + interval '5 days', now() + interval '5 days 4 hours', true, null, '{pl}', 50, 5, 'pending');

-- ------------------------------------------------------------------------------------------
-- Quest: four stops without events (venue QR codes).
-- ------------------------------------------------------------------------------------------

insert into public.quests (id, organization_id, city_id, title, description, duration_minutes,
  xp_reward, token_reward, status) values
  ('60000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002', 'lublin',
   'Szlak bram Starego Miasta',
   'Od Bramy Krakowskiej do Zamku. Zeskanuj kod w każdym punkcie.', 90, 150, 15, 'approved');

insert into public.quest_stops (quest_id, venue_id, position, description) values
  ('60000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000009', 1, 'Symbol miasta i dawne wejście do grodu.'),
  ('60000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000008', 2, 'Dawny ratusz, dziś sala sądowa i podziemia.'),
  ('60000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000005', 3, 'Brama między miastem chrześcijańskim i żydowskim.'),
  ('60000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000006', 4, 'Zamek z kaplicą Trójcy Świętej.');

-- ------------------------------------------------------------------------------------------
-- Rewards
-- ------------------------------------------------------------------------------------------

insert into public.rewards (id, organization_id, title, description, token_cost, stock, redeem_cooldown_days, status) values
  ('70000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000003', 'Kawa filtrowana',
   'Duża kawa z przelewu, na miejscu lub na wynos.', 20, 50, 7, 'approved'),
  ('70000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000003', 'Ciasto dnia do kawy',
   'Kawałek ciasta do dowolnej kawy.', 30, null, 7, 'approved');

-- ------------------------------------------------------------------------------------------
-- XP and tokens (through the same function the RPCs use, so the ledgers stay consistent).
-- ------------------------------------------------------------------------------------------

select private.award('10000000-0000-4000-8000-000000000001', 240, 45, 'seed:start', 'admin', null, 'Seed: starting balance');
select private.award('10000000-0000-4000-8000-000000000002', 120, 20, 'seed:start', 'admin', null, 'Seed: starting balance');

select private.award(('20000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid,
  60 + (n * 37) % 200, 5, 'seed:start', 'admin', null, 'Seed: starting balance')
from generate_series(1, 15) n;

-- RSVPs (going_count is maintained by a trigger).
insert into public.event_rsvps (user_id, event_id, status)
select ('20000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid, e.id::uuid,
  case when n % 4 = 0 then 'interested' else 'going' end::public.rsvp_status
from generate_series(1, 15) n
cross join (values ('50000000-0000-4000-8000-000000000001', 15), ('50000000-0000-4000-8000-000000000002', 6),
                   ('50000000-0000-4000-8000-000000000003', 12), ('50000000-0000-4000-8000-000000000005', 8)) e(id, people)
where n <= e.people;

-- Organizer follows: Ola follows CSK.
insert into public.organization_follows (user_id, organization_id) values
  ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001');
