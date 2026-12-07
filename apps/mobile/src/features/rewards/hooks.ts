import { useQuery } from '@tanstack/react-query';

import { fetchRewards } from './api';

// Not on the persisted list: the catalogue is cheap to refetch, and this root will also hold
// claim state later, which must never reach the disk.
export const rewardKeys = {
  all: ['rewards'] as const,
  list: () => [...rewardKeys.all, 'list'] as const,
};

export function useRewards() {
  return useQuery({ queryKey: rewardKeys.list(), queryFn: fetchRewards });
}
