import { useQuery } from '@tanstack/react-query';

import { fetchMonthlyRanking } from './api';

export const leaderboardKeys = {
  all: ['leaderboard'] as const,
  universities: (period: 'month' | 'year') =>
    [...leaderboardKeys.all, 'universities', period] as const,
};

export function useMonthlyRanking() {
  return useQuery({
    queryKey: leaderboardKeys.universities('month'),
    queryFn: fetchMonthlyRanking,
  });
}
