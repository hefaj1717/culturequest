import type { RpcRow, WithNullable } from '@culturequest/db-types';

import { mockResponse, usesMockData } from '@/lib/mockApi';
import { getSupabase } from '@/lib/supabase';

import { mockProfileRow } from './mock';
import type { MyProfile } from './types';

/** One row of `get_my_profile()`; the columns from left joins and optional fields can be null. */
export type MyProfileRow = WithNullable<
  RpcRow<'get_my_profile'>,
  | 'first_name'
  | 'last_name'
  | 'avatar_url'
  | 'university_id'
  | 'university_name'
  | 'membership_status'
  | 'next_level_xp'
>;

export function toMyProfile(row: MyProfileRow): MyProfile {
  return {
    id: row.id,
    firstName: row.first_name ?? '',
    lastName: row.last_name,
    avatarUrl: row.avatar_url,
    university:
      row.university_id !== null && row.university_name !== null
        ? { id: row.university_id, name: row.university_name }
        : null,
    membershipStatus: row.membership_status,
    totalXp: row.total_xp,
    tokens: row.tokens,
    tokensAvailable: row.tokens_available,
    level: row.level,
    levelXpStart: row.level_xp_start,
    nextLevelXp: row.next_level_xp,
  };
}

export class ProfileMissingError extends Error {
  constructor() {
    super('get_my_profile() returned no row for the signed-in user');
    this.name = 'ProfileMissingError';
  }
}

/** A signed-in user always has a profile, so "empty" here means a brand-new account. */
export async function fetchMyProfile(): Promise<MyProfile> {
  if (usesMockData()) {
    const row = await mockResponse(mockProfileRow, {
      ...mockProfileRow,
      total_xp: 0,
      tokens: 0,
      tokens_available: 0,
      level: 1,
      level_xp_start: 0,
      next_level_xp: 100,
    });
    return toMyProfile(row);
  }
  const { data, error } = await getSupabase().rpc('get_my_profile');
  if (error) throw error;
  const row = (data as MyProfileRow[])[0];
  if (row === undefined) throw new ProfileMissingError();
  return toMyProfile(row);
}
