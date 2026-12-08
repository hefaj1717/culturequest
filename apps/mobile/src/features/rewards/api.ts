import { mockResponse } from '@/lib/mockApi';

import { mockRewardRows } from './mock';
import type { Partner, RewardListItem } from './types';

/** Row of the planned `rewards` table joined with the partner. Stage 2: derive from db-types. */
export interface RewardRow {
  id: string;
  title: string;
  token_cost: number;
  partner: Partner;
  image_url: string | null;
  image_blurhash: string | null;
}

export function toRewardListItem(row: RewardRow): RewardListItem {
  return {
    id: row.id,
    title: row.title,
    tokenCost: row.token_cost,
    partner: { id: row.partner.id, name: row.partner.name },
    imageUrl: row.image_url,
    imageBlurhash: row.image_blurhash,
  };
}

export async function fetchRewards(): Promise<RewardListItem[]> {
  const rows = await mockResponse(mockRewardRows, []);
  return rows.map(toRewardListItem);
}
