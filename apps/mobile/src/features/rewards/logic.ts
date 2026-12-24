import type { Reward, RewardState } from './types';

/** The user's code is still running at `now` (a hold past expires_at no longer counts). */
export function hasActiveCode(reward: Reward, now: Date): boolean {
  return (
    reward.activeRedemption !== null &&
    new Date(reward.activeRedemption.expiresAt).getTime() > now.getTime()
  );
}

/**
 * The one state shown for a reward. Order when several apply: active code, out of stock,
 * cooldown, missing tokens, closed now. `tokensAvailable` already excludes tokens held by codes.
 * An active code that has run out by `now` is ignored, so "Masz aktywny kod" goes away by itself.
 */
export function rewardState(reward: Reward, tokensAvailable: number, now: Date): RewardState {
  if (hasActiveCode(reward, now)) return { kind: 'activeCode' };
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
export function sortRewards(
  rewards: Reward[],
  tokensAvailable: number,
  now: Date,
): RewardWithState[] {
  return rewards
    .map((reward) => ({ reward, state: rewardState(reward, tokensAvailable, now) }))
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

/**
 * What the redemption QR encodes: `cqr1.<6 digits>`. Not `cq1.` (check-in), so the check-in
 * scanner can tell a reward code apart and say so, and the partner panel (stage 9) can scan it.
 */
export const REWARD_QR_PREFIX = 'cqr1.';

export function rewardQrPayload(code: string): string {
  return `${REWARD_QR_PREFIX}${code}`;
}

export function isRewardQrPayload(raw: string): boolean {
  return /^cqr1\.\d{6}$/.test(raw.trim());
}

/** Earliest moment one of the user's codes runs out, to refresh the list right then. */
export function nextCodeExpiry(rewards: Reward[], now: Date): number | null {
  const times = rewards
    .filter((reward) => hasActiveCode(reward, now))
    .map((reward) => new Date(reward.activeRedemption?.expiresAt ?? 0).getTime());
  return times.length > 0 ? Math.min(...times) : null;
}
