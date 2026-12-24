import { useQuery } from '@tanstack/react-query';

import { fetchRewards } from './api';
import type { Reward } from './types';

// Not on the persisted list: rewards carry the user's active code state, which must never reach
// the disk (the code itself is fetched only by the redemption screen, stage 7 task 3).
export const rewardKeys = {
  all: ['rewards'] as const,
  list: () => [...rewardKeys.all, 'list'] as const,
};

export function useRewards() {
  return useQuery({ queryKey: rewardKeys.list(), queryFn: fetchRewards });
}

/** One reward from the same list query (opening details from the profile is instant). */
export function useReward(id: string) {
  return useQuery({
    queryKey: rewardKeys.list(),
    queryFn: fetchRewards,
    select: (rewards: Reward[]) => rewards.find((reward) => reward.id === id) ?? null,
  });
}
