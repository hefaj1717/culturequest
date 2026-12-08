import { mockResponse } from '@/lib/mockApi';

import { buildMockEventRows } from './mock';
import type { EventCategory, EventListItem, Organizer, Venue } from './types';

/**
 * Row as Supabase returns it for
 * `select('*, venue:venues(id, name, address), organizer:organizers(id, name)')`.
 * Stage 2: derive from `@culturequest/db-types` instead of writing it by hand.
 */
export interface EventRow {
  id: string;
  title: string;
  category: EventCategory;
  starts_at: string;
  ends_at: string;
  is_free: boolean;
  price_pln: number | null;
  languages: string[];
  xp_reward: number;
  image_url: string | null;
  image_blurhash: string | null;
  going_count: number;
  venue: Venue;
  organizer: Organizer;
}

export function toEventListItem(row: EventRow): EventListItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    isFree: row.is_free,
    pricePln: row.price_pln,
    languages: row.languages,
    xpReward: row.xp_reward,
    imageUrl: row.image_url,
    imageBlurhash: row.image_blurhash,
    goingCount: row.going_count,
    venue: { id: row.venue.id, name: row.venue.name, address: row.venue.address },
    organizer: { id: row.organizer.id, name: row.organizer.name },
  };
}

/** Upcoming and ongoing events in the city, ordered by start time. */
export async function fetchEvents(): Promise<EventListItem[]> {
  const rows = await mockResponse(buildMockEventRows(new Date()), []);
  return rows.map(toEventListItem);
}
