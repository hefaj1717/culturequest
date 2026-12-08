/** One university in the monthly ranking: average XP per active student. */
export interface UniversityRank {
  universityId: string;
  name: string;
  shortName: string;
  rank: number;
  avgXp: number;
  isMine: boolean;
}
