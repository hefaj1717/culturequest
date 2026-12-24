import type { RpcRow, Tables } from '@culturequest/db-types';

import { mockResponse, usesMockData } from '@/lib/mockApi';
import { getSupabase } from '@/lib/supabase';

import { mockRankingRows, mockUniversityRows } from './mock';
import type { RankingPeriod, University, UniversityRank } from './types';

export type UniversityRankingRow = RpcRow<'university_ranking'>;
export type UniversityRow = Pick<Tables<'universities'>, 'id' | 'name' | 'short_name'>;

export function toUniversityRank(row: UniversityRankingRow): UniversityRank {
  return {
    universityId: row.university_id,
    name: row.name,
    shortName: row.short_name,
    rank: row.rank,
    avgXp: row.avg_xp,
    activeStudents: row.active_students,
    isMine: row.is_mine,
  };
}

export function toUniversity(row: UniversityRow): University {
  return { id: row.id, name: row.name, shortName: row.short_name };
}

/** Universities of the user's city with at least 5 active students in the period. */
export async function fetchRanking(period: RankingPeriod): Promise<UniversityRank[]> {
  if (usesMockData()) {
    const rows = await mockResponse(mockRankingRows(period), []);
    return rows.map(toUniversityRank);
  }
  const { data, error } = await getSupabase().rpc('university_ranking', { p_period: period });
  if (error) throw error;
  return (data as UniversityRankingRow[]).map(toUniversityRank);
}

/** Name of one university. Holds no student numbers: those come only from the ranking. */
export async function fetchUniversity(id: string): Promise<University | null> {
  if (usesMockData()) {
    const rows = await mockResponse(mockUniversityRows, []);
    const row = rows.find((candidate) => candidate.id === id);
    return row ? toUniversity(row) : null;
  }
  const { data, error } = await getSupabase()
    .from('universities')
    .select('id, name, short_name')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? toUniversity(data) : null;
}
