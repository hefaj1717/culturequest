import { mockResponse } from '@/lib/mockApi';

import { mockMonthlyRankingRows } from './mock';
import type { UniversityRank } from './types';

/** Row of the planned `university_ranking(period)` RPC. Stage 2: derive from db-types. */
export interface UniversityRankingRow {
  university_id: string;
  name: string;
  short_name: string;
  rank: number;
  avg_xp: number;
  is_mine: boolean;
}

export function toUniversityRank(row: UniversityRankingRow): UniversityRank {
  return {
    universityId: row.university_id,
    name: row.name,
    shortName: row.short_name,
    rank: row.rank,
    avgXp: row.avg_xp,
    isMine: row.is_mine,
  };
}

export async function fetchMonthlyRanking(): Promise<UniversityRank[]> {
  const rows = await mockResponse(mockMonthlyRankingRows, []);
  return rows.map(toUniversityRank);
}
