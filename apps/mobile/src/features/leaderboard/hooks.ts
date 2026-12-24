import { useQuery } from '@tanstack/react-query';

import { fetchRanking, fetchUniversity } from './api';
import type { RankingPeriod } from './types';

// `leaderboard` is on PERSISTED_QUERY_ROOTS: aggregated, the same for everyone in the city
// except `isMine`, and the cache is cleared on sign-out (clearUserData).
export const leaderboardKeys = {
  all: ['leaderboard'] as const,
  universities: (period: RankingPeriod) =>
    [...leaderboardKeys.all, 'universities', period] as const,
  university: (id: string) => [...leaderboardKeys.all, 'university', id] as const,
};

export function useRanking(period: RankingPeriod) {
  return useQuery({
    queryKey: leaderboardKeys.universities(period),
    queryFn: () => fetchRanking(period),
  });
}

export function useMonthlyRanking() {
  return useRanking('month');
}

export function useUniversity(id: string) {
  return useQuery({ queryKey: leaderboardKeys.university(id), queryFn: () => fetchUniversity(id) });
}
