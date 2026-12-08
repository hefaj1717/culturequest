import { mockResponse } from '@/lib/mockApi';

import { mockProfileRow } from './mock';
import type { MyProfile, University } from './types';

/** Shape returned by the planned `get_my_profile()` RPC. Stage 2: derive from db-types. */
export interface MyProfileRow {
  id: string;
  first_name: string;
  last_name: string | null;
  avatar_url: string | null;
  university: University | null;
  total_xp: number;
  tokens: number;
  level: number;
  level_xp_start: number;
  next_level_xp: number | null;
}

export function toMyProfile(row: MyProfileRow): MyProfile {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    avatarUrl: row.avatar_url,
    university: row.university ? { id: row.university.id, name: row.university.name } : null,
    totalXp: row.total_xp,
    tokens: row.tokens,
    level: row.level,
    levelXpStart: row.level_xp_start,
    nextLevelXp: row.next_level_xp,
  };
}

/** A signed-in user always has a profile, so "empty" here means a brand-new account. */
export async function fetchMyProfile(): Promise<MyProfile> {
  const row = await mockResponse(mockProfileRow, {
    ...mockProfileRow,
    total_xp: 0,
    tokens: 0,
    level: 1,
    level_xp_start: 0,
    next_level_xp: 100,
  });
  return toMyProfile(row);
}
