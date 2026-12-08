import { toMyProfile } from './api';
import { levelKey, levelProgress } from './logic';
import { mockProfileRow } from './mock';

describe('levelProgress', () => {
  it('matches the profile spec: 1 240 XP is 260 XP short of the next level', () => {
    const progress = levelProgress(toMyProfile(mockProfileRow));
    expect(progress.remaining).toBe(260);
    expect(progress.fraction).toBeCloseTo((1240 - 750) / (1500 - 750));
  });

  it('is full at the top level and clamps odd data', () => {
    expect(levelProgress({ totalXp: 9000, levelXpStart: 5000, nextLevelXp: null })).toEqual({
      fraction: 1,
      remaining: null,
    });
    expect(levelProgress({ totalXp: 10, levelXpStart: 100, nextLevelXp: 200 }).fraction).toBe(0);
    expect(levelProgress({ totalXp: 300, levelXpStart: 100, nextLevelXp: 200 })).toEqual({
      fraction: 1,
      remaining: 0,
    });
  });
});

describe('levelKey', () => {
  it('clamps to the named levels', () => {
    expect(levelKey(3)).toBe('levels.3');
    expect(levelKey(0)).toBe('levels.1');
    expect(levelKey(9)).toBe('levels.5');
  });
});
