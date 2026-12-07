import type { UniversityRankingRow } from './types';

/** Top three, plus the user's university when it is below the podium. */
export function selectPodiumWithMine(rows: UniversityRankingRow[]): {
  podium: UniversityRankingRow[];
  mine: UniversityRankingRow | null;
} {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  const podium = sorted.slice(0, 3);
  const mine = sorted.find((row) => row.is_mine && !podium.includes(row)) ?? null;
  return { podium, mine };
}
