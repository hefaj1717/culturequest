import type { UniversityRank } from './types';

/** Top three, plus the user's university when it is below the podium. */
export function selectPodiumWithMine(rows: UniversityRank[]): {
  podium: UniversityRank[];
  mine: UniversityRank | null;
} {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  const podium = sorted.slice(0, 3);
  const mine = sorted.find((row) => row.isMine && !podium.includes(row)) ?? null;
  return { podium, mine };
}
