import type { RpcRow, WithNullable } from '@culturequest/db-types';

import { mockResponse, usesMockData } from '@/lib/mockApi';
import { toRpcResult } from '@/lib/rpcResult';
import { getSupabase } from '@/lib/supabase';

import { mockCancel, mockRedemptionStatus, mockRewardRows, mockStart } from './mock';
import { isNetworkFailure } from './redeemLogic';
import type { RedemptionCode, RedemptionStatus, RedemptionStatusInfo, Reward } from './types';

/** One row of `my_rewards()`; nullable columns listed explicitly (the generator cannot tell). */
export type RewardRow = WithNullable<
  RpcRow<'my_rewards'>,
  | 'description'
  | 'partner_address'
  | 'image_url'
  | 'image_blurhash'
  | 'available_from'
  | 'available_until'
  | 'available_days'
  | 'available_start_time'
  | 'available_end_time'
  | 'stock_left'
  | 'cooldown_until'
  | 'active_redemption_id'
  | 'active_expires_at'
>;

export function toReward(row: RewardRow): Reward {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    tokenCost: row.token_cost,
    partner: { id: row.partner_id, name: row.partner_name, address: row.partner_address },
    imageUrl: row.image_url,
    imageBlurhash: row.image_blurhash,
    availability: {
      from: row.available_from,
      until: row.available_until,
      days: row.available_days,
      startTime: row.available_start_time,
      endTime: row.available_end_time,
    },
    cooldownDays: row.redeem_cooldown_days,
    openNow: row.open_now,
    stockLeft: row.stock_left,
    cooldownUntil: row.cooldown_until,
    activeRedemption:
      row.active_redemption_id !== null && row.active_expires_at !== null
        ? { id: row.active_redemption_id, expiresAt: row.active_expires_at }
        : null,
  };
}

/** Rewards in the user's city, cheapest first. Mocks only in the dev bypass. */
export async function fetchRewards(): Promise<Reward[]> {
  if (usesMockData()) {
    const rows = await mockResponse(mockRewardRows, []);
    return rows.map(toReward);
  }
  const { data, error } = await getSupabase().rpc('my_rewards');
  if (error) throw error;
  return (data as RewardRow[]).map(toReward);
}

/**
 * `redeem_reward_start` refused, or the request never reached the server (`reason: 'network'`).
 * The message never contains the code; only the reason and what the screen needs to explain it.
 */
export class RedeemError extends Error {
  constructor(
    readonly reason: string,
    readonly details: { availableAt?: string; tokensNeeded?: number } = {},
  ) {
    super(`redeem failed: ${reason}`);
    this.name = 'RedeemError';
  }
}

function asRedeemError(error: unknown): RedeemError {
  if (error instanceof RedeemError) return error;
  return new RedeemError(isNetworkFailure(error) ? 'network' : 'unexpected');
}

const STATUSES: readonly RedemptionStatus[] = ['pending', 'confirmed', 'expired', 'cancelled'];

function toStatus(value: unknown): RedemptionStatus {
  return STATUSES.find((status) => status === value) ?? 'pending';
}

/** Answer of `redeem_reward_start` (a new code, or the running one: `duplicate`). */
export function toRedemptionCode(
  rewardId: string,
  fields: Record<string, unknown>,
): RedemptionCode {
  const text = (key: string) => (typeof fields[key] === 'string' ? (fields[key] as string) : '');
  return {
    redemptionId: text('redemption_id'),
    rewardId,
    rewardTitle: text('reward_title'),
    code: text('code'),
    expiresAt: text('expires_at'),
    serverNow: text('server_now'),
    tokenCost: typeof fields.token_cost === 'number' ? fields.token_cost : 0,
  };
}

/** Holds the tokens and returns a 6-digit code for 5 minutes (or the code already running). */
export async function startRedemption(rewardId: string): Promise<RedemptionCode> {
  if (usesMockData()) return mockStart(rewardId);
  let data: unknown;
  try {
    const response = await getSupabase().rpc('redeem_reward_start', { p_reward_id: rewardId });
    if (response.error) throw response.error;
    data = response.data;
  } catch (error) {
    throw asRedeemError(error);
  }
  const result = toRpcResult(data as Parameters<typeof toRpcResult>[0]);
  if (!result.success) {
    const { available_at: availableAt, tokens_needed: tokensNeeded } = result.fields;
    throw new RedeemError(result.error ?? 'unexpected', {
      availableAt: typeof availableAt === 'string' ? availableAt : undefined,
      tokensNeeded: typeof tokensNeeded === 'number' ? tokensNeeded : undefined,
    });
  }
  const code = toRedemptionCode(rewardId, result.fields);
  if (!/^\d{6}$/.test(code.code) || !code.redemptionId || !code.expiresAt) {
    throw new RedeemError('unexpected');
  }
  return code;
}

export type RedemptionRow = RpcRow<'my_redemption'>;

export function toRedemptionStatusInfo(row: RedemptionRow): RedemptionStatusInfo {
  return {
    id: row.id,
    rewardTitle: row.reward_title,
    status: toStatus(row.status),
    expiresAt: row.expires_at,
    serverNow: row.server_now,
  };
}

export class RedemptionNotFoundError extends Error {
  constructor() {
    super('my_redemption returned no row');
    this.name = 'RedemptionNotFoundError';
  }
}

/** Where one own code stands now (the code itself is never sent again). */
export async function fetchRedemptionStatus(redemptionId: string): Promise<RedemptionStatusInfo> {
  if (usesMockData()) return mockRedemptionStatus(redemptionId);
  const { data, error } = await getSupabase().rpc('my_redemption', {
    p_redemption_id: redemptionId,
  });
  if (error) throw error;
  const row = (data as RedemptionRow[])[0];
  if (row === undefined) throw new RedemptionNotFoundError();
  return toRedemptionStatusInfo(row);
}

/**
 * Releases the hold. Returns the final status: 'cancelled', 'expired' (ran out meanwhile) or
 * 'confirmed' (the barista was quicker: `already_confirmed`).
 */
export async function cancelRedemption(redemptionId: string): Promise<RedemptionStatus> {
  if (usesMockData()) return mockCancel(redemptionId);
  let data: unknown;
  try {
    const response = await getSupabase().rpc('redeem_reward_cancel', {
      p_redemption_id: redemptionId,
    });
    if (response.error) throw response.error;
    data = response.data;
  } catch (error) {
    throw asRedeemError(error);
  }
  const result = toRpcResult(data as Parameters<typeof toRpcResult>[0]);
  if (result.success) return toStatus(result.fields.status);
  if (result.error === 'already_confirmed') return 'confirmed';
  // not_found: nothing of ours to release.
  if (result.error === 'not_found') return 'cancelled';
  throw new RedeemError(result.error ?? 'unexpected');
}
