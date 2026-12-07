/**
 * Shapes of the rows the app will read from Supabase (events joined with venue and organizer,
 * as returned by `select('*, venue:venues(*), organizer:organizers(id, name)')`).
 * Stage 2 replaces these with types derived from `@culturequest/db-types` – keep field names
 * in snake_case and identical to the planned columns.
 */
export const EVENT_CATEGORIES = [
  'music',
  'theatre',
  'exhibition',
  'film',
  'walk',
  'workshop',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface Venue {
  id: string;
  name: string;
  address: string | null;
}

export interface Organizer {
  id: string;
  name: string;
}

export interface EventListItem {
  id: string;
  title: string;
  category: EventCategory;
  starts_at: string;
  ends_at: string;
  is_free: boolean;
  price_pln: number | null;
  /** ISO 639-1 codes of the languages the event is held in; empty for music without words. */
  languages: string[];
  xp_reward: number;
  image_url: string | null;
  image_blurhash: string | null;
  going_count: number;
  venue: Venue;
  organizer: Organizer;
}
