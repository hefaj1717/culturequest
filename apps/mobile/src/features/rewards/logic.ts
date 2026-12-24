import type { Reward, RewardState } from './types';

/**
 * The one state shown for a reward. Order when several apply: active code, out of stock,
 * cooldown, missing tokens, closed now. `tokensAvailable` already excludes tokens held by codes.
 */
export function rewardState(reward: Reward, tokensAvailable: number): RewardState {
  if (reward.activeRedemption) return { kind: 'activeCode' };
  if (reward.stockLeft !== null && reward.stockLeft <= 0) return { kind: 'outOfStock' };
  if (reward.cooldownUntil) return { kind: 'cooldown', until: reward.cooldownUntil };
  const missing = reward.tokenCost - tokensAvailable;
  if (missing > 0) return { kind: 'missingTokens', missing };
  if (!reward.openNow) return { kind: 'closed' };
  return { kind: 'ready' };
}

export interface RewardWithState {
  reward: Reward;
  state: RewardState;
}

function group(state: RewardState): number {
  if (state.kind === 'activeCode') return 0;
  if (state.kind === 'ready') return 1;
  return 2;
}

/**
 * Profile list: an active code first, then what can be redeemed now (cheapest first), then the
 * rest by how few tokens are missing.
 */
export function sortRewards(rewards: Reward[], tokensAvailable: number): RewardWithState[] {
  return rewards
    .map((reward) => ({ reward, state: rewardState(reward, tokensAvailable) }))
    .sort(
      (a, b) =>
        group(a.state) - group(b.state) ||
        Math.max(0, a.reward.tokenCost - tokensAvailable) -
          Math.max(0, b.reward.tokenCost - tokensAvailable) ||
        a.reward.tokenCost - b.reward.tokenCost,
    );
}

/** ISO weekdays grouped into runs: [1,2,3,4,5,7] → [[1,5],[7,7]]. */
export function weekdayRuns(days: number[]): [number, number][] {
  const sorted = [...new Set(days)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const day of sorted) {
    const last = runs[runs.length - 1];
    if (last && day === last[1] + 1) last[1] = day;
    else runs.push([day, day]);
  }
  return runs;
}

/** All seven days (or no list) means no weekday limit. */
export function hasWeekdayLimit(days: number[] | null): days is number[] {
  return days !== null && new Set(days.filter((d) => d >= 1 && d <= 7)).size < 7;
}
