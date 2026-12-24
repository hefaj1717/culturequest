export type RankingPeriod = 'month' | 'year';

/**
 * One university in the ranking: average XP per active student in the period. Only
 * universities with at least 5 active students are in the ranking (the database leaves the
 * others out), so `activeStudents` is never a small number someone could be picked out of.
 */
export interface UniversityRank {
  universityId: string;
  name: string;
  shortName: string;
  rank: number;
  avgXp: number;
  activeStudents: number;
  isMine: boolean;
}

export interface University {
  id: string;
  name: string;
  shortName: string;
}
