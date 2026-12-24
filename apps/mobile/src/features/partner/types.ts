/** Outcome of `redeem_reward_confirm` as the partner screen shows it. */
export type ConfirmResult =
  | { ok: true; rewardTitle: string; tokenCost: number }
  | { ok: false; reason: ConfirmErrorKey; rewardTitle: string | null };

/** Translation keys under `partner.error`. */
export type ConfirmErrorKey =
  | 'invalid'
  | 'expired'
  | 'ownCode'
  | 'withdrawn'
  | 'outOfStock'
  | 'notEnoughTokens'
  | 'rateLimited'
  | 'notAllowed'
  | 'offline'
  | 'generic';
