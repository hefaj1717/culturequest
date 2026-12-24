export interface Partner {
  id: string;
  name: string;
  /** Null when the partner has not given one: the screen then shows no address line. */
  address: string | null;
}

/** When a reward can be redeemed, in Lublin wall-clock time. Null = no limit. */
export interface RewardAvailability {
  /** Calendar dates, "2027-01-05". */
  from: string | null;
  until: string | null;
  /** ISO weekdays, 1 = Monday. */
  days: number[] | null;
  /** "08:00:00". */
  startTime: string | null;
  endTime: string | null;
}

/** A partner's reward with the signed-in user's own state (from `my_rewards()`). */
export interface Reward {
  id: string;
  title: string;
  description: string | null;
  tokenCost: number;
  partner: Partner;
  imageUrl: string | null;
  imageBlurhash: string | null;
  availability: RewardAvailability;
  /** Days after a confirmed redemption before the same user may redeem again. */
  cooldownDays: number;
  /** Decided by the server when the list was fetched. */
  openNow: boolean;
  /** Items not held by anyone; null = unlimited. */
  stockLeft: number | null;
  /** ISO time from which the user may redeem again; null = no cooldown. */
  cooldownUntil: string | null;
  /** The user's code that is still waiting for the partner. */
  activeRedemption: { id: string; expiresAt: string } | null;
}

/** The one state a reward is shown in. When several apply, the first in this list wins. */
export type RewardState =
  | { kind: 'activeCode' }
  | { kind: 'outOfStock' }
  | { kind: 'cooldown'; until: string }
  | { kind: 'missingTokens'; missing: number }
  | { kind: 'closed' }
  | { kind: 'ready' };

export type RedemptionStatus = 'pending' | 'confirmed' | 'expired' | 'cancelled';

/**
 * A running code from `redeem_reward_start`. Lives only in memory (never on disk, never logged):
 * the query root `rewards` is not persisted, and the key carries the `redemption` segment.
 */
export interface RedemptionCode {
  redemptionId: string;
  rewardId: string;
  rewardTitle: string;
  code: string;
  expiresAt: string;
  /** Server clock when the answer was made, ISO. */
  serverNow: string;
  tokenCost: number;
}

/** Status of one own code from `my_redemption` (never includes the code itself). */
export interface RedemptionStatusInfo {
  id: string;
  rewardTitle: string;
  status: RedemptionStatus;
  expiresAt: string;
  serverNow: string;
}
