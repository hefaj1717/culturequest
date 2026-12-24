import { hasWeekdayLimit, rewardState, sortRewards, weekdayRuns } from './logic';
import type { Reward } from './types';

function reward(overrides: Partial<Reward> = {}): Reward {
  return {
    id: 'r1',
    title: 'Kawa filtrowana',
    description: null,
    tokenCost: 20,
    partner: { id: 'p1', name: 'Kawiarnia Ratuszowa', address: null },
    imageUrl: null,
    imageBlurhash: null,
    availability: { from: null, until: null, days: null, startTime: null, endTime: null },
    cooldownDays: 7,
    openNow: true,
    stockLeft: null,
    cooldownUntil: null,
    activeRedemption: null,
    ...overrides,
  };
}

const everythingWrong: Partial<Reward> = {
  activeRedemption: { id: 'h1', expiresAt: '2026-12-24T12:05:00Z' },
  stockLeft: 0,
  cooldownUntil: '2026-12-30T10:00:00Z',
  tokenCost: 500,
  openNow: false,
};

describe('rewardState', () => {
  it('is ready when nothing stands in the way', () => {
    expect(rewardState(reward(), 20)).toEqual({ kind: 'ready' });
  });

  it.each([
    ['activeCode', {}],
    ['outOfStock', { activeRedemption: null }],
    ['cooldown', { activeRedemption: null, stockLeft: 1 }],
    ['missingTokens', { activeRedemption: null, stockLeft: null, cooldownUntil: null }],
    ['closed', { activeRedemption: null, stockLeft: 3, cooldownUntil: null, tokenCost: 10 }],
  ] as const)('picks %s first when everything after it applies too', (kind, fix) => {
    expect(rewardState(reward({ ...everythingWrong, ...fix }), 100).kind).toBe(kind);
  });

  it('counts missing tokens against the available balance', () => {
    expect(rewardState(reward({ tokenCost: 30 }), 15)).toEqual({
      kind: 'missingTokens',
      missing: 15,
    });
  });

  it('keeps the cooldown date', () => {
    expect(rewardState(reward({ cooldownUntil: '2027-01-02T13:05:00Z' }), 50)).toEqual({
      kind: 'cooldown',
      until: '2027-01-02T13:05:00Z',
    });
  });

  it('unlimited stock (null) is never out of stock', () => {
    expect(rewardState(reward({ stockLeft: null }), 50).kind).toBe('ready');
  });
});

describe('sortRewards', () => {
  it('puts the active code first, then what can be claimed (cheapest first), then the rest by missing tokens', () => {
    const rewards = [
      reward({ id: 'expensive', tokenCost: 150 }),
      reward({ id: 'cake', tokenCost: 30 }),
      reward({ id: 'closed', tokenCost: 25, openNow: false }),
      reward({ id: 'coffee', tokenCost: 20 }),
      reward({ id: 'active', tokenCost: 10, activeRedemption: { id: 'h', expiresAt: 'x' } }),
      reward({ id: 'gone', tokenCost: 10, stockLeft: 0 }),
    ];
    expect(sortRewards(rewards, 40).map(({ reward: r }) => r.id)).toEqual([
      'active',
      'coffee',
      'cake',
      'gone',
      'closed',
      'expensive',
    ]);
  });
});

describe('weekdays', () => {
  it('groups days into runs', () => {
    expect(weekdayRuns([5, 1, 2, 3, 4, 7])).toEqual([
      [1, 5],
      [7, 7],
    ]);
    expect(weekdayRuns([6, 7])).toEqual([[6, 7]]);
  });

  it('treats no list and all seven days as no limit', () => {
    expect(hasWeekdayLimit(null)).toBe(false);
    expect(hasWeekdayLimit([1, 2, 3, 4, 5, 6, 7])).toBe(false);
    expect(hasWeekdayLimit([1, 2, 3, 4, 5])).toBe(true);
  });
});
