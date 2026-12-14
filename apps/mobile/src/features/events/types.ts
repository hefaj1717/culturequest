/**
 * Domain types used by screens, hooks and logic. Database rows (snake_case) are mapped onto
 * these only in `api.ts`. Dates stay ISO strings so the query cache survives JSON persistence.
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
  /** Fits a map pin or a stamp: "CSK", "Teatr NN". */
  shortName: string;
  address: string | null;
  latitude: number;
  longitude: number;
}

export interface Organizer {
  id: string;
  name: string;
}

export interface EventListItem {
  id: string;
  title: string;
  category: EventCategory;
  startsAt: string;
  endsAt: string;
  isFree: boolean;
  pricePln: number | null;
  /** ISO 639-1 codes of the languages the event is held in; empty for music without words. */
  languages: string[];
  xpReward: number;
  tokenReward: number;
  imageUrl: string | null;
  imageBlurhash: string | null;
  goingCount: number;
  venue: Venue;
  organizer: Organizer;
  /** The signed-in user said "Wybieram się". */
  isGoing: boolean;
}

/**
 * Lists are cached on disk, so check-in state lives only here: the details query is kept in
 * memory (its key root is not on PERSISTED_QUERY_ROOTS).
 */
export interface EventDetails extends EventListItem {
  description: string | null;
  /** The signed-in user has checked in here. */
  hasCheckedIn: boolean;
}

/** What the server filters by (see `search_events` in migration 0003). */
export interface EventSearchParams {
  query: string;
  categories: EventCategory[];
  freeOnly: boolean;
  /** ISO 639-1, e.g. "en"; null = any language. */
  language: string | null;
  /** Events running at some point in [from, to); ISO strings, null = no bound. */
  from: string | null;
  to: string | null;
  limit: number;
}

/** Keyset cursor: the last event of the previous page. */
export interface EventCursor {
  startsAt: string;
  id: string;
}

export interface EventPage {
  items: EventListItem[];
  /** Null when this was the last page. */
  nextCursor: EventCursor | null;
}
