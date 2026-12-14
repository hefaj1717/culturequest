import type { RpcRow, Tables, WithNullable } from '@culturequest/db-types';

import { mockResponse, usesMockData } from '@/lib/mockApi';
import { getSupabase } from '@/lib/supabase';

import { mockCheckInHistoryRows, mockStampRows } from './mock';
import type { CheckInHistoryItem, PassportStamp } from './types';

/** One row of `my_passport()`: every venue in the user's city, collected or not. */
export type PassportStampRow = WithNullable<RpcRow<'my_passport'>, 'collected_at'>;

/** `check_ins` with the event (null for a venue check-in) and the venue, as selected below. */
export type CheckInHistoryRow = Pick<Tables<'check_ins'>, 'id' | 'xp_earned' | 'created_at'> & {
  event: Pick<Tables<'events'>, 'title'> | null;
  venue: Pick<Tables<'venues'>, 'name'>;
};

const HISTORY_LIMIT = 20;

export function toPassportStamp(row: PassportStampRow): PassportStamp {
  return {
    id: row.venue_id,
    venueName: row.venue_name,
    shortName: row.short_name,
    collectedAt: row.collected_at,
  };
}

export function toCheckInHistoryItem(row: CheckInHistoryRow): CheckInHistoryItem {
  return {
    id: row.id,
    eventTitle: row.event?.title ?? null,
    venueName: row.venue.name,
    xpEarned: row.xp_earned,
    createdAt: row.created_at,
  };
}

export async function fetchPassport(): Promise<PassportStamp[]> {
  if (usesMockData()) {
    const rows = await mockResponse(
      mockStampRows,
      mockStampRows.map((stamp) => ({ ...stamp, collected_at: null })),
    );
    return rows.map(toPassportStamp);
  }
  const { data, error } = await getSupabase().rpc('my_passport');
  if (error) throw error;
  return (data as PassportStampRow[]).map(toPassportStamp);
}

/** The user's latest check-ins, newest first (RLS: own rows only). */
export async function fetchVisitHistory(): Promise<CheckInHistoryItem[]> {
  if (usesMockData()) {
    const rows = await mockResponse(mockCheckInHistoryRows, []);
    return rows.map(toCheckInHistoryItem);
  }
  const { data, error } = await getSupabase()
    .from('check_ins')
    .select('id, xp_earned, created_at, event:events(title), venue:venues!inner(name)')
    .order('created_at', { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) throw error;
  return data.map(toCheckInHistoryItem);
}
