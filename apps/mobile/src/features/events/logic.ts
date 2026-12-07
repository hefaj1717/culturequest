import { addDays, dayKey, relativeDay } from '@/lib/format';

import type { EventCategory, EventListItem } from './types';

export function isLive(event: EventListItem, now: Date): boolean {
  const start = Date.parse(event.starts_at);
  const end = Date.parse(event.ends_at);
  return start <= now.getTime() && now.getTime() < end;
}

function hasEnded(event: EventListItem, now: Date): boolean {
  return Date.parse(event.ends_at) <= now.getTime();
}

function byStart(a: EventListItem, b: EventListItem): number {
  return Date.parse(a.starts_at) - Date.parse(b.starts_at);
}

/** The day an event is listed under: today while it is live, otherwise its start day. */
function listingDay(event: EventListItem, now: Date): Date {
  return isLive(event, now) ? now : new Date(event.starts_at);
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
    .filter((event) => relativeDay(new Date(event.starts_at), now) !== 'later')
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

/** Calendar days of "this weekend": the coming Saturday and Sunday, or what is left of it. */
export function weekendDays(now: Date): string[] {
  const weekday = now.getDay(); // 0 = Sunday, 6 = Saturday
  if (weekday === 0) return [dayKey(now)];
  const saturday = addDays(now, 6 - weekday);
  return [dayKey(saturday), dayKey(addDays(saturday, 1))];
}

/** Lower-case, without diacritics, so "lodz", "Łódź" and "ŁÓDŹ" all match. */
export function normalizeForSearch(text: string): string {
  return text
    .toLocaleLowerCase('pl-PL')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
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

export function applyFilters(
  events: EventListItem[],
  filters: EventFilters,
  query: string,
  now: Date,
): EventListItem[] {
  const weekend = filters.when === 'weekend' ? weekendDays(now) : null;
  return events.filter((event) => {
    const day = dayKey(listingDay(event, now));
    if (filters.when === 'today' && day !== dayKey(now)) return false;
    if (weekend && !weekend.includes(day)) return false;
    if (filters.free && !event.is_free) return false;
    if (filters.english && !event.languages.includes('en')) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(event.category)) return false;
    return matchesQuery(event, query);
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
