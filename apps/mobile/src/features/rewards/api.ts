import type { RpcRow, WithNullable } from '@culturequest/db-types';

import { mockResponse, usesMockData } from '@/lib/mockApi';
import { getSupabase } from '@/lib/supabase';

import { mockRewardRows } from './mock';
import type { Reward } from './types';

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
