import type { RewardListItem } from './types';

export interface RewardWithAvailability {
  reward: RewardListItem;
  /** Tokens still missing; 0 when the reward can be claimed now. */
  missing: number;
}

/** Claimable rewards first (cheapest first), then the rest by how little is missing. */
export function sortRewardsByAvailability(
  rewards: RewardListItem[],
  tokens: number,
): RewardWithAvailability[] {
  return rewards
    .map((reward) => ({ reward, missing: Math.max(0, reward.tokenCost - tokens) }))
    .sort((a, b) => a.missing - b.missing || a.reward.tokenCost - b.reward.tokenCost);
}
