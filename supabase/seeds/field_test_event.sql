-- Test data for a real check-in (local or the dev project, never production): an approved event
-- that is on right now, owned by the organization of organizer@culturequest.test, so that
-- account can show its rotating QR (app: Profil → Kod QR do testów, laptop: pnpm qr:test).
--
-- Each run adds a new event, so the same student can check in again (one check-in per event).
--
-- At a venue from the seed (by short name), for 3 hours:
--   docker exec -i supabase_db_culturequest psql -U postgres -d postgres \
--     -v venue=CSK -v hours=3 < supabase/seeds/field_test_event.sql
--
-- Anywhere else (creates or moves a test venue named <name>, short name "Test"), e.g. Bologna:
--   docker exec -i supabase_db_culturequest psql -U postgres -d postgres \
--     -v name='Piazza San Francesco 8, Bologna' -v lat=44.4952358 -v lng=11.3351511 \
--     -v hours=3 < supabase/seeds/field_test_event.sql
--
-- Coordinates: OpenStreetMap (Nominatim) or Google Maps (press and hold → the numbers on top).
-- The check-in accepts 150 m, so put the point at the entrance.

\set ON_ERROR_STOP on
\if :{?hours}
\else
  \set hours 3
\endif
\if :{?venue}
\elif :{?lat}
  \if :{?name}
  \else
    \set name 'Punkt testowy'
  \endif
\else
  \echo 'Give -v venue=<short name> or -v lat=... -v lng=... [-v name=...]'
  \quit
\endif

begin;

create temp table field_test (venue_id uuid, organization_id uuid, event_id uuid) on commit drop;

insert into field_test (organization_id)
select m.organization_id
from public.organization_members m
join auth.users u on u.id = m.user_id
where u.email = 'organizer@culturequest.test'
limit 1;

\if :{?venue}
update field_test set venue_id = (
  select v.id from public.venues v where v.short_name = :'venue' limit 1
);
\else
-- The test venue belongs to the organizer's organization, so its venue QR works too.
insert into public.venues (city_id, organization_id, name, short_name, address, latitude, longitude)
select 'lublin', f.organization_id, :'name', 'Test', :'name', :lat, :lng
from field_test f
where not exists (select 1 from public.venues v where v.name = :'name' and v.short_name = 'Test');

update public.venues v set latitude = :lat, longitude = :lng
where v.name = :'name' and v.short_name = 'Test';

update field_test set venue_id = (
  select v.id from public.venues v where v.name = :'name' and v.short_name = 'Test'
);
\endif

do $$
begin
  if (select organization_id from field_test) is null then
    raise exception 'organizer@culturequest.test has no organization: run supabase db reset (seed) first';
  end if;
  if (select venue_id from field_test) is null then
    raise exception 'venue not found: check -v venue=<short name> (e.g. CSK, Teatr NN, Zamek)';
  end if;
end;
$$;

with inserted as (
  insert into public.events (organization_id, venue_id, title, description, category, starts_at,
    ends_at, is_free, languages, xp_reward, token_reward, status)
  select f.organization_id, f.venue_id,
    'Test w terenie: ' || v.name,
    'Wydarzenie testowe do sprawdzenia check-inu. Nie pokazujemy go w produkcji.',
    'walk', now() - interval '5 minutes', now() + make_interval(hours => :hours),
    true, array['pl'], 50, 5, 'approved'
  from field_test f join public.venues v on v.id = f.venue_id
  returning id
)
update field_test set event_id = (select id from inserted);

select e.id as event_id, e.title, v.id as venue_id, v.latitude, v.longitude,
  to_char(e.ends_at at time zone 'Europe/Warsaw', 'HH24:MI') as ends_at_warsaw
from field_test f
join public.events e on e.id = f.event_id
join public.venues v on v.id = f.venue_id;

commit;

\echo 'Na ekranie z kodem wybierz to wydarzenie w sekcji „Wydarzenia”, nie miejsce:'
\echo 'kod miejsca zalicza się raz na osobę i na zawsze.'
