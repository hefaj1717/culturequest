import type { MembershipStatus } from '@/features/profile/types';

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

/** Where a university stands in one period, or null: not ranked (fewer than 5 active students). */
export function standingOf(rows: UniversityRank[] | undefined, universityId: string) {
  return rows?.find((row) => row.universityId === universityId) ?? null;
}

/** Why the user's university is not on the list, if it is not. Never a student count. */
export type MyRankingNote = 'noUniversity' | 'pending' | 'notRanked' | null;

export function myRankingNote(
  membership: { universityId: string | null; status: MembershipStatus | null },
  rows: UniversityRank[],
): MyRankingNote {
  if (membership.universityId === null || membership.status === null) return 'noUniversity';
  // Pending or rejected: only a confirmed student e-mail counts in the ranking.
  if (membership.status !== 'verified') return 'pending';
  return rows.some((row) => row.universityId === membership.universityId) ? null : 'notRanked';
}
