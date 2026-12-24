import { toReward, type RewardRow } from './api';
import { mockRewardRows } from './mock';

const row: RewardRow = {
  id: '70000000-0000-4000-8000-000000000005',
  title: 'Śniadanie studenckie',
  description: 'Owsianka i kawa.',
  token_cost: 25,
  partner_id: '30000000-0000-4000-8000-000000000003',
  partner_name: 'Kawiarnia Ratuszowa',
  partner_address: null,
  image_url: null,
  image_blurhash: null,
  available_from: null,
  available_until: '2027-01-31',
  available_days: [1, 2, 3, 4, 5],
  available_start_time: '08:00:00',
  available_end_time: '11:00:00',
  redeem_cooldown_days: 7,
  open_now: false,
  stock_left: 3,
  cooldown_until: null,
  active_redemption_id: 'h1',
  active_expires_at: '2026-12-24T09:05:00+00:00',
};

describe('toReward', () => {
  it('maps a my_rewards() row to the domain type', () => {
    expect(toReward(row)).toEqual({
      id: row.id,
      title: 'Śniadanie studenckie',
      description: 'Owsianka i kawa.',
      tokenCost: 25,
      partner: { id: row.partner_id, name: 'Kawiarnia Ratuszowa', address: null },
      imageUrl: null,
      imageBlurhash: null,
      availability: {
        from: null,
        until: '2027-01-31',
        days: [1, 2, 3, 4, 5],
        startTime: '08:00:00',
        endTime: '11:00:00',
      },
      cooldownDays: 7,
      openNow: false,
      stockLeft: 3,
      cooldownUntil: null,
      activeRedemption: { id: 'h1', expiresAt: '2026-12-24T09:05:00+00:00' },
    });
  });

  it('has no active code without both id and expiry', () => {
    expect(toReward({ ...row, active_redemption_id: null }).activeRedemption).toBeNull();
  });

  it('maps every mock row', () => {
    expect(mockRewardRows.map(toReward)).toHaveLength(mockRewardRows.length);
  });
});
