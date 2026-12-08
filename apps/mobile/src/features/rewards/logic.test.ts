import { toRewardListItem } from './api';
import { sortRewardsByAvailability } from './logic';
import { mockRewardRows } from './mock';

describe('sortRewardsByAvailability', () => {
  it('puts claimable rewards first and counts missing tokens for the rest', () => {
    const sorted = sortRewardsByAvailability(mockRewardRows.map(toRewardListItem), 35);
    expect(sorted.map(({ reward, missing }) => [reward.tokenCost, missing])).toEqual([
      [20, 0],
      [30, 0],
      [50, 15],
      [80, 45],
    ]);
  });
});
