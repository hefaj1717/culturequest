import { mockResponse } from '@/lib/mockApi';

import { mockCheckInHistoryRows, mockStampRows } from './mock';
import type { CheckInHistoryItem, PassportStamp } from './types';

/** Row of the planned `my_passport` view. Stage 2: derive from db-types. */
export interface PassportStampRow {
  id: string;
  venue_name: string;
  short_name: string;
  collected_at: string | null;
}

/** Row of the user's check-ins joined with event and venue. Stage 2: derive from db-types. */
export interface CheckInHistoryRow {
  id: string;
  event_title: string;
  venue_name: string;
  xp_earned: number;
  created_at: string;
}

export function toPassportStamp(row: PassportStampRow): PassportStamp {
  return {
    id: row.id,
    venueName: row.venue_name,
    shortName: row.short_name,
    collectedAt: row.collected_at,
  };
}

export function toCheckInHistoryItem(row: CheckInHistoryRow): CheckInHistoryItem {
  return {
    id: row.id,
    eventTitle: row.event_title,
    venueName: row.venue_name,
    xpEarned: row.xp_earned,
    createdAt: row.created_at,
  };
}

export async function fetchPassport(): Promise<PassportStamp[]> {
  const rows = await mockResponse(
    mockStampRows,
    mockStampRows.map((stamp) => ({ ...stamp, collected_at: null })),
  );
  return rows.map(toPassportStamp);
}

export async function fetchVisitHistory(): Promise<CheckInHistoryItem[]> {
  const rows = await mockResponse(mockCheckInHistoryRows, []);
  return rows.map(toCheckInHistoryItem);
}
