import { addDays, dayKey, relativeDay } from '@/lib/format';

import type { EventCategory, EventListItem, EventSearchParams } from './types';

export function isLive(event: EventListItem, now: Date): boolean {
  const start = Date.parse(event.startsAt);
  const end = Date.parse(event.endsAt);
  return start <= now.getTime() && now.getTime() < end;
}

function hasEnded(event: EventListItem, now: Date): boolean {
  return Date.parse(event.endsAt) <= now.getTime();
}

function byStart(a: EventListItem, b: EventListItem): number {
  return Date.parse(a.startsAt) - Date.parse(b.startsAt);
}

/** The day an event is listed under: today while it is live, otherwise its start day. */
function listingDay(event: EventListItem, now: Date): Date {
  return isLive(event, now) ? now : new Date(event.startsAt);
}

export const HOME_UPCOMING_LIMIT = 5;

/** Home: what is on now, and the next few events today and tomorrow. */
export function selectHomeEvents(
  events: EventListItem[],
  now: Date,
): { live: EventListItem[]; upcoming: EventListItem[] } {
  const sorted = [...events].sort(byStart);
  const live = sorted.filter((event) => isLive(event, now));
  const upcoming = sorted
    .filter((event) => !isLive(event, now) && !hasEnded(event, now))
    .filter((event) => relativeDay(new Date(event.startsAt), now) !== 'later')
    .slice(0, HOME_UPCOMING_LIMIT);
  return { live, upcoming };
}

export interface DaySection {
  key: string;
  date: Date;
  events: EventListItem[];
}

export function groupByDay(events: EventListItem[], now: Date): DaySection[] {
  const sections = new Map<string, DaySection>();
  for (const event of [...events].sort(byStart)) {
    if (hasEnded(event, now)) continue;
    const date = listingDay(event, now);
    const key = dayKey(date);
    const section = sections.get(key) ?? { key, date, events: [] };
    section.events.push(event);
    sections.set(key, section);
  }
  return [...sections.values()];
}

export interface EventFilters {
  when: 'today' | 'weekend' | null;
  free: boolean;
  english: boolean;
  categories: EventCategory[];
}

export const NO_FILTERS: EventFilters = {
  when: null,
  free: false,
  english: false,
  categories: [],
};

export const EVENT_PAGE_SIZE = 20;
/** How far ahead the list reaches; the server has the same limit (migration 0003). */
export const EVENT_HORIZON_DAYS = 30;
/** The map shows one big page instead of paging (server maximum: 200). */
export const MAP_PAGE_SIZE = 200;

export function startOfDay(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

export interface DayRange {
  from: Date;
  to: Date;
}

/** "Dziś": from midnight to midnight (ended events are dropped by the server anyway). */
export function todayRange(now: Date): DayRange {
  const from = startOfDay(now);
  return { from, to: addDays(from, 1) };
}

/** "Ten weekend": the coming Saturday and Sunday, or what is left of it. */
export function weekendRange(now: Date): DayRange {
  const today = startOfDay(now);
  const weekday = today.getDay(); // 0 = Sunday, 6 = Saturday
  const from = weekday === 0 || weekday === 6 ? today : addDays(today, 6 - weekday);
  const monday = addDays(today, weekday === 0 ? 1 : 8 - weekday);
  return { from, to: monday };
}

/**
 * What the server filters by. Day ranges start at midnight, so the params (and the query key
 * built from them) stay the same all day instead of changing every second.
 */
export function toSearchParams(
  filters: EventFilters,
  query: string,
  now: Date,
  limit: number = EVENT_PAGE_SIZE,
): EventSearchParams {
  const range =
    filters.when === 'today'
      ? todayRange(now)
      : filters.when === 'weekend'
        ? weekendRange(now)
        : null;
  return {
    query: query.trim(),
    categories: [...filters.categories].sort(),
    freeOnly: filters.free,
    language: filters.english ? 'en' : null,
    from: range ? range.from.toISOString() : null,
    to: range ? range.to.toISOString() : null,
    limit,
  };
}

/** Home: what is on now, today and tomorrow – one page is plenty. */
export function homeSearchParams(now: Date): EventSearchParams {
  return {
    ...toSearchParams(NO_FILTERS, '', now),
    to: addDays(startOfDay(now), 2).toISOString(),
  };
}

/** Lower-case, without diacritics, so "lodz", "Łódź" and "ŁÓDŹ" all match. */
export function normalizeForSearch(text: string): string {
  return text
    .toLocaleLowerCase('pl-PL')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** One field for events, places and organizers. */
export function matchesQuery(event: EventListItem, query: string): boolean {
  const needle = normalizeForSearch(query);
  if (!needle) return true;
  return [event.title, event.venue.name, event.organizer.name].some((field) =>
    normalizeForSearch(field).includes(needle),
  );
}

/**
 * The same rules as `search_events` in Postgres, for mock data (dev bypass) only. Real accounts
 * always filter on the server, so events on pages not downloaded yet are found too.
 */
export function filterEvents(
  events: EventListItem[],
  params: EventSearchParams,
  now: Date,
): EventListItem[] {
  const horizon = addDays(now, EVENT_HORIZON_DAYS).getTime();
  const from = params.from ? Date.parse(params.from) : null;
  const to = params.to ? Date.parse(params.to) : null;
  return [...events].sort(byStart).filter((event) => {
    const start = Date.parse(event.startsAt);
    const end = Date.parse(event.endsAt);
    if (end <= now.getTime() || start >= horizon) return false;
    if (from !== null && end <= from) return false;
    if (to !== null && start >= to) return false;
    if (params.freeOnly && !event.isFree) return false;
    if (params.language && !event.languages.includes(params.language)) return false;
    if (params.categories.length > 0 && !params.categories.includes(event.category)) return false;
    return matchesQuery(event, params.query);
  });
}

export function activeFilterCount(filters: EventFilters): number {
  return (
    (filters.when ? 1 : 0) +
    (filters.free ? 1 : 0) +
    (filters.english ? 1 : 0) +
    filters.categories.length
  );
}

/** Check-in opens 30 min before the start and closes 30 min after the end (as on the server). */
export const CHECK_IN_MARGIN_MS = 30 * 60 * 1000;

export type EventPhase = 'upcoming' | 'checkIn' | 'ended';

export function eventPhase(
  event: Pick<EventListItem, 'startsAt' | 'endsAt'>,
  now: Date,
): EventPhase {
  const time = now.getTime();
  if (time < Date.parse(event.startsAt) - CHECK_IN_MARGIN_MS) return 'upcoming';
  if (time < Date.parse(event.endsAt) + CHECK_IN_MARGIN_MS) return 'checkIn';
  return 'ended';
}

/** What the sticky button on the details screen does. */
export type EventAction = 'going' | 'checkIn' | 'checkedIn' | 'ended';

export function eventAction(
  event: Pick<EventListItem, 'startsAt' | 'endsAt'> & { hasCheckedIn: boolean },
  now: Date,
): EventAction {
  if (event.hasCheckedIn) return 'checkedIn';
  const phase = eventPhase(event, now);
  return phase === 'upcoming' ? 'going' : phase;
}
