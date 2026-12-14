import type { RpcRow, WithNullable } from '@culturequest/db-types';

import { mockResponse, usesMockData } from '@/lib/mockApi';
import { getSupabase } from '@/lib/supabase';

import { filterEvents } from './logic';
import { buildMockEventRows } from './mock';
import type {
  EventCursor,
  EventDetails,
  EventListItem,
  EventPage,
  EventSearchParams,
} from './types';

type NullableEventColumns = 'image_url' | 'image_blurhash' | 'price_pln' | 'venue_address';

/** One row of `search_events()` (migration 0003). */
export type EventRow = WithNullable<RpcRow<'search_events'>, NullableEventColumns>;
/** One row of `get_event()`: the list columns plus the description. */
export type EventDetailsRow = WithNullable<
  RpcRow<'get_event'>,
  NullableEventColumns | 'description'
>;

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
    tokenReward: row.token_reward,
    imageUrl: row.image_url,
    imageBlurhash: row.image_blurhash,
    goingCount: row.going_count,
    venue: {
      id: row.venue_id,
      name: row.venue_name,
      shortName: row.venue_short_name,
      address: row.venue_address,
      latitude: row.venue_latitude,
      longitude: row.venue_longitude,
    },
    organizer: { id: row.organization_id, name: row.organization_name },
    isGoing: row.is_going,
  };
}

export function toEventDetails(row: EventDetailsRow): EventDetails {
  return {
    ...toEventListItem(row),
    description: row.description,
    hasCheckedIn: row.has_checked_in,
  };
}

function nextCursor(items: EventListItem[], limit: number): EventCursor | null {
  const last = items[items.length - 1];
  return items.length === limit && last ? { startsAt: last.startsAt, id: last.id } : null;
}

async function fetchMockPage(
  params: EventSearchParams,
  cursor: EventCursor | null,
): Promise<EventPage> {
  const rows = await mockResponse(mockRows(), []);
  const all = filterEvents(rows.map(toEventListItem), params, new Date());
  const start = cursor ? all.findIndex((item) => item.id === cursor.id) + 1 : 0;
  const items = all.slice(start, start + params.limit);
  return { items, nextCursor: nextCursor(items, params.limit) };
}

/** One page of approved, not-ended events in the next 30 days; search and filters on the server. */
export async function fetchEventsPage(
  params: EventSearchParams,
  cursor: EventCursor | null,
): Promise<EventPage> {
  if (usesMockData()) return fetchMockPage(params, cursor);
  const { data, error } = await getSupabase().rpc('search_events', {
    p_query: params.query,
    p_categories: params.categories,
    p_free_only: params.freeOnly,
    // The SQL parameters accept null; the generated types only know `?: string`.
    p_language: params.language ?? undefined,
    p_from: params.from ?? undefined,
    p_to: params.to ?? undefined,
    p_after_starts_at: cursor?.startsAt,
    p_after_id: cursor?.id,
    p_limit: params.limit,
  });
  if (error) throw error;
  const items = (data as EventRow[]).map(toEventListItem);
  return { items, nextCursor: nextCursor(items, params.limit) };
}

export class EventNotFoundError extends Error {
  constructor(readonly eventId: string) {
    super(`Event ${eventId} does not exist or is not visible`);
    this.name = 'EventNotFoundError';
  }
}

export async function fetchEventDetails(eventId: string): Promise<EventDetails> {
  if (usesMockData()) {
    const rows = await mockResponse(mockRows(), []);
    const row = rows.find((item) => item.id === eventId);
    if (!row) throw new EventNotFoundError(eventId);
    return toEventDetails(row);
  }
  const { data, error } = await getSupabase().rpc('get_event', { p_event_id: eventId });
  if (error) throw error;
  const row = (data as EventDetailsRow[])[0];
  if (!row) throw new EventNotFoundError(eventId);
  return toEventDetails(row);
}

const UNIQUE_VIOLATION = '23505';

/** Dev bypass: remembers "Wybieram się" taps so a refetch of the mocks does not undo them. */
const mockGoing = new Map<string, boolean>();

function mockRows(): EventDetailsRow[] {
  return buildMockEventRows(new Date()).map((row) => {
    const going = mockGoing.get(row.id);
    if (going === undefined || going === row.is_going) return row;
    return { ...row, is_going: going, going_count: row.going_count + (going ? 1 : -1) };
  });
}

export class NotSignedInError extends Error {
  constructor() {
    super('No signed-in user');
    this.name = 'NotSignedInError';
  }
}

/**
 * "Wybieram się" on or off. RLS allows it only for the user's own row and only for approved
 * events that have not ended; a trigger recounts `going_count`.
 */
export async function setGoing(eventId: string, going: boolean): Promise<void> {
  if (usesMockData()) {
    await mockResponse(undefined, undefined);
    mockGoing.set(eventId, going);
    return;
  }
  const supabase = getSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new NotSignedInError();
  const rsvps = supabase.from('event_rsvps');
  if (!going) {
    const { error } = await rsvps.delete().eq('event_id', eventId).eq('user_id', userId);
    if (error) throw error;
    return;
  }
  const inserted = await rsvps.insert({ user_id: userId, event_id: eventId, status: 'going' });
  // An older "interested" row: only `status` may be updated (column grant), so no upsert.
  if (inserted.error?.code === UNIQUE_VIOLATION) {
    const { error } = await supabase
      .from('event_rsvps')
      .update({ status: 'going' })
      .eq('event_id', eventId)
      .eq('user_id', userId);
    if (error) throw error;
    return;
  }
  if (inserted.error) throw inserted.error;
}
