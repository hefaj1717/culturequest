-- 0003: search and filters for the event list (stage 4).
--
-- The app pages through events 20 at a time, so search and filters must run here: filtering
-- only the downloaded pages would miss events from pages not yet fetched.
--
-- public.search_events() is SECURITY INVOKER: RLS still decides what the user sees (approved
-- events, own RSVPs). The list is cached on the phone's disk, so it carries no check-in state;
-- get_event() (details, memory-only cache) says whether the user has checked in. Text search ignores case and Polish diacritics
-- ("lodz" finds "Łódź", "sklodowska" finds "Skłodowska").

create extension if not exists unaccent with schema extensions;

-- ============================================================================================
-- Settings
-- ============================================================================================

-- How far ahead the list reaches.
create function private.event_list_horizon() returns interval
language sql immutable set search_path = '' as $$ select interval '30 days' $$;

create function private.event_list_max_page() returns integer
language sql immutable set search_path = '' as $$ select 200 $$;

-- ============================================================================================
-- Helpers
-- ============================================================================================

-- Lower case without diacritics. unaccent() itself is only STABLE (its dictionary could change);
-- naming the dictionary explicitly makes it safe to call from an IMMUTABLE wrapper.
create function private.search_text(p_text text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(p_text, '')))
$$;

-- A LIKE pattern matching p_query anywhere, with %, _ and \ in the query taken literally.
create function private.contains_pattern(p_query text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select '%' || replace(replace(replace(private.search_text(trim(p_query)), '\', '\\'), '%', '\%'), '_', '\_') || '%'
$$;

-- ============================================================================================
-- API
-- ============================================================================================

-- Approved events that have not ended and start within the horizon, ordered by start time.
--   p_query        title, venue or organizer; null or blank = everything
--   p_categories   null or empty = all categories
--   p_free_only    only free events
--   p_language     ISO 639-1 code the event is held in (e.g. 'en'); null = any
--   p_from, p_to   only events running at some point in [p_from, p_to) ("Dziś", "Ten weekend")
--   p_after_starts_at, p_after_id   keyset cursor: the last row of the previous page
--   p_limit        page size, 1..200
create function public.search_events(
  p_query text default null,
  p_categories public.event_category[] default null,
  p_free_only boolean default false,
  p_language text default null,
  p_from timestamptz default null,
  p_to timestamptz default null,
  p_after_starts_at timestamptz default null,
  p_after_id uuid default null,
  p_limit integer default 20
)
returns table (
  id uuid, title text, category public.event_category, starts_at timestamptz, ends_at timestamptz,
  is_free boolean, price_pln numeric, languages text[], xp_reward integer, token_reward integer,
  image_url text, image_blurhash text, going_count integer,
  venue_id uuid, venue_name text, venue_short_name text, venue_address text,
  venue_latitude double precision, venue_longitude double precision,
  organization_id uuid, organization_name text,
  is_going boolean
)
language sql stable security invoker set search_path = '' as $$
  with params as (
    select
      nullif(trim(coalesce(p_query, '')), '') as query,
      nullif(p_categories, '{}') as categories,
      least(greatest(coalesce(p_limit, 20), 1), private.event_list_max_page()) as page_size
  )
  select e.id, e.title, e.category, e.starts_at, e.ends_at,
    e.is_free, e.price_pln, e.languages, e.xp_reward, e.token_reward,
    e.image_url, e.image_blurhash, e.going_count,
    v.id, v.name, v.short_name, v.address, v.latitude, v.longitude,
    o.id, o.name,
    exists (select 1 from public.event_rsvps r
            where r.event_id = e.id and r.user_id = (select auth.uid()) and r.status = 'going')
  from public.events e
  join public.venues v on v.id = e.venue_id
  join public.organizations o on o.id = e.organization_id
  cross join params p
  where e.status = 'approved'
    and e.ends_at > now()
    and e.starts_at < now() + private.event_list_horizon()
    and (p.categories is null or e.category = any (p.categories))
    and (not coalesce(p_free_only, false) or e.is_free)
    and (p_language is null or p_language = any (e.languages))
    and (p_from is null or e.ends_at > p_from)
    and (p_to is null or e.starts_at < p_to)
    and (p.query is null
      or private.search_text(e.title) like private.contains_pattern(p.query)
      or private.search_text(v.name) like private.contains_pattern(p.query)
      or private.search_text(o.name) like private.contains_pattern(p.query))
    and (p_after_starts_at is null or (e.starts_at, e.id) > (p_after_starts_at, coalesce(p_after_id, '00000000-0000-0000-0000-000000000000'::uuid)))
  order by e.starts_at, e.id
  limit (select page_size from params);
$$;
comment on function public.search_events is
  'Event list for Odkrywaj and Główna: search, filters and keyset paging. RLS applies (invoker).';

-- One event for its details screen: the list columns plus the description. Ended events stay
-- readable (history, links); RLS decides visibility. No row = not found or not visible.
create function public.get_event(p_event_id uuid)
returns table (
  id uuid, title text, description text, category public.event_category,
  starts_at timestamptz, ends_at timestamptz,
  is_free boolean, price_pln numeric, languages text[], xp_reward integer, token_reward integer,
  image_url text, image_blurhash text, going_count integer,
  venue_id uuid, venue_name text, venue_short_name text, venue_address text,
  venue_latitude double precision, venue_longitude double precision,
  organization_id uuid, organization_name text,
  is_going boolean, has_checked_in boolean
)
language sql stable security invoker set search_path = '' as $$
  select e.id, e.title, e.description, e.category, e.starts_at, e.ends_at,
    e.is_free, e.price_pln, e.languages, e.xp_reward, e.token_reward,
    e.image_url, e.image_blurhash, e.going_count,
    v.id, v.name, v.short_name, v.address, v.latitude, v.longitude,
    o.id, o.name,
    exists (select 1 from public.event_rsvps r
            where r.event_id = e.id and r.user_id = (select auth.uid()) and r.status = 'going'),
    exists (select 1 from public.check_ins c
            where c.event_id = e.id and c.user_id = (select auth.uid()))
  from public.events e
  join public.venues v on v.id = e.venue_id
  join public.organizations o on o.id = e.organization_id
  where e.id = p_event_id;
$$;

-- ============================================================================================
-- Grants
-- ============================================================================================

revoke all on function
  private.event_list_horizon(),
  private.event_list_max_page(),
  private.search_text(text),
  private.contains_pattern(text),
  public.search_events(text, public.event_category[], boolean, text, timestamptz, timestamptz,
    timestamptz, uuid, integer),
  public.get_event(uuid)
from public, anon, authenticated;

grant execute on function
  public.search_events(text, public.event_category[], boolean, text, timestamptz, timestamptz,
    timestamptz, uuid, integer),
  public.get_event(uuid)
to authenticated;

-- Called inside search_events, which runs as the caller.
grant execute on function
  private.event_list_horizon(),
  private.event_list_max_page(),
  private.search_text(text),
  private.contains_pattern(text)
to authenticated;
