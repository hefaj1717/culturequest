-- 120 extra events for the stage 4 smoothness test (scrolling 100+ events, paging by 20).
-- Development only, never part of seed.sql. Load after `supabase db reset`:
--   docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/scroll_test_events.sql
-- Remove again:
--   docker exec -i supabase_db_culturequest psql -U postgres -d postgres -c "delete from public.events where description like '[test przewijania]%'"
-- Uses the organizations and venues from seed.sql; spread over the next 30 days.

insert into public.events (organization_id, venue_id, title, description, category, starts_at, ends_at,
  is_free, price_pln, languages, xp_reward, token_reward, status)
select
  o.id,
  v.id,
  t.title || ' – ' || (n / 6 + 1)::text,
  '[test przewijania] Wydarzenie do sprawdzenia płynności listy. Usuń po teście.',
  t.category::public.event_category,
  date_trunc('hour', now()) + make_interval(hours => 2 + n * 6),
  date_trunc('hour', now()) + make_interval(hours => 4 + n * 6),
  n % 3 <> 0,
  case when n % 3 = 0 then 20 end,
  case when n % 4 = 0 then '{pl,en}'::text[] else '{pl}'::text[] end,
  30 + (n % 4) * 10,
  5,
  'approved'
from generate_series(0, 119) as n
cross join lateral (
  select * from (values
    ('Koncert kameralny', 'music'), ('Spektakl studencki', 'theatre'), ('Oprowadzanie kuratorskie', 'exhibition'),
    ('Pokaz filmowy z rozmową', 'film'), ('Spacer po Starym Mieście', 'walk'), ('Warsztaty linorytu', 'workshop')
  ) as titles (title, category)
  offset (n % 6) limit 1
) t
cross join lateral (
  select id from public.venues order by id offset (n % (select count(*) from public.venues)) limit 1
) v
cross join lateral (
  select id from public.organizations where kind = 'institution' order by id
  offset (n % (select count(*) from public.organizations where kind = 'institution')) limit 1
) o;
