import { sortRewardsByAvailability } from './logic';
import { mockRewards } from './mock';

describe('sortRewardsByAvailability', () => {
  it('puts claimable rewards first and counts missing tokens for the rest', () => {
    const sorted = sortRewardsByAvailability(mockRewards, 35);
    expect(sorted.map(({ reward, missing }) => [reward.token_cost, missing])).toEqual([
      [20, 0],
      [30, 0],
      [50, 15],
      [80, 45],
    ]);
  });
});
