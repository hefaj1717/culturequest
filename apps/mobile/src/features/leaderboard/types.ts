/** Row of the planned `university_ranking(period)` RPC: average XP per active student. */
export interface UniversityRankingRow {
  university_id: string;
  name: string;
  short_name: string;
  rank: number;
  avg_xp: number;
  is_mine: boolean;
}
