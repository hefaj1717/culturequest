import { mockResponse } from '@/lib/mockApi';

import { mockProfile } from './mock';
import type { MyProfile } from './types';

/** A signed-in user always has a profile, so "empty" here means a brand-new account. */
export async function fetchMyProfile(): Promise<MyProfile> {
  return mockResponse(mockProfile, {
    ...mockProfile,
    total_xp: 0,
    tokens: 0,
    level: 1,
    level_xp_start: 0,
    next_level_xp: 100,
  });
}
