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
  startsAt: string;
  endsAt: string;
  isFree: boolean;
  pricePln: number | null;
  /** ISO 639-1 codes of the languages the event is held in; empty for music without words. */
  languages: string[];
  xpReward: number;
  imageUrl: string | null;
  imageBlurhash: string | null;
  goingCount: number;
  venue: Venue;
  organizer: Organizer;
}
