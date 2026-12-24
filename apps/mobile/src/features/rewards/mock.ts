import type { RewardRow } from './api';
import type { RedemptionCode, RedemptionStatus, RedemptionStatusInfo } from './types';

// Partner names are placeholders until real cafés sign up. One reward per state the screen shows.
const kawiarnia = {
  partner_id: 'partner-pod-brama',
  partner_name: 'Kawiarnia Pod Bramą',
  partner_address: 'ul. Przykładowa 1 (adres testowy)',
};
const ksiegarnia = {
  partner_id: 'partner-na-grodzkiej',
  partner_name: 'Księgarnia-kawiarnia Na Grodzkiej',
  partner_address: null,
};
const bistro = {
  partner_id: 'partner-kampus',
  partner_name: 'Bistro Kampus',
  partner_address: null,
};

const base = {
  description: null,
  image_url: null,
  image_blurhash: null,
  available_from: null,
  available_until: null,
  available_days: null,
  available_start_time: null,
  available_end_time: null,
  redeem_cooldown_days: 7,
  open_now: true,
  stock_left: null,
  cooldown_until: null,
  active_redemption_id: null,
  active_expires_at: null,
} satisfies Partial<RewardRow>;

export const mockRewardRows: RewardRow[] = [
  {
    ...base,
    ...kawiarnia,
    id: 'reward-espresso',
    title: 'Espresso albo herbata',
    description: 'Na miejscu albo na wynos.',
    token_cost: 20,
    stock_left: 12,
  },
  {
    ...base,
    ...ksiegarnia,
    id: 'reward-ciasto',
    title: 'Kawałek sernika do kawy',
    token_cost: 30,
  },
  {
    ...base,
    ...bistro,
    id: 'reward-lunch',
    title: 'Zupa dnia',
    token_cost: 50,
    available_days: [1, 2, 3, 4, 5],
    available_start_time: '12:00:00',
    available_end_time: '16:00:00',
  },
  {
    ...base,
    ...kawiarnia,
    id: 'reward-bilet',
    title: 'Kawa i ciasto dla dwóch osób',
    token_cost: 80,
  },
];

// Dev bypass only: a fake code that the "barista" never confirms. Kept in memory.
const MOCK_HOLD_MS = 5 * 60 * 1000;
const mockHolds = new Map<string, { code: RedemptionCode; status: RedemptionStatus }>();

export function mockStart(rewardId: string): RedemptionCode {
  const running = [...mockHolds.values()].find(
    (hold) =>
      hold.code.rewardId === rewardId &&
      hold.status === 'pending' &&
      new Date(hold.code.expiresAt).getTime() > Date.now(),
  );
  if (running) return { ...running.code, serverNow: new Date().toISOString() };
  const reward = mockRewardRows.find((row) => row.id === rewardId);
  const code: RedemptionCode = {
    redemptionId: `mock-hold-${rewardId}-${Date.now()}`,
    rewardId,
    rewardTitle: reward?.title ?? '',
    code: '482913',
    expiresAt: new Date(Date.now() + MOCK_HOLD_MS).toISOString(),
    serverNow: new Date().toISOString(),
    tokenCost: reward?.token_cost ?? 0,
  };
  mockHolds.set(code.redemptionId, { code, status: 'pending' });
  return code;
}

export function mockRedemptionStatus(redemptionId: string): RedemptionStatusInfo {
  const hold = mockHolds.get(redemptionId);
  const expired = hold ? new Date(hold.code.expiresAt).getTime() <= Date.now() : true;
  const status = hold?.status ?? 'expired';
  return {
    id: redemptionId,
    rewardTitle: hold?.code.rewardTitle ?? '',
    status: status === 'pending' && expired ? 'expired' : status,
    expiresAt: hold?.code.expiresAt ?? new Date().toISOString(),
    serverNow: new Date().toISOString(),
  };
}

export function mockCancel(redemptionId: string): RedemptionStatus {
  const hold = mockHolds.get(redemptionId);
  if (hold && hold.status === 'pending') hold.status = 'cancelled';
  return hold?.status ?? 'cancelled';
}
