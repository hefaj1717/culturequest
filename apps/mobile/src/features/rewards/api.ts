import { mockResponse } from '@/lib/mockApi';

import { mockRewards } from './mock';
import type { RewardListItem } from './types';

export async function fetchRewards(): Promise<RewardListItem[]> {
  return mockResponse(mockRewards, []);
}
