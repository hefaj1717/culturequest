import { mockResponse } from '@/lib/mockApi';

import { mockMonthlyRanking } from './mock';
import type { UniversityRankingRow } from './types';

export async function fetchMonthlyRanking(): Promise<UniversityRankingRow[]> {
  return mockResponse(mockMonthlyRanking, []);
}
