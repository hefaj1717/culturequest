import { levelKey, levelProgress } from './logic';
import { mockProfile } from './mock';

describe('levelProgress', () => {
  it('matches the profile spec: 1 240 XP is 260 XP short of the next level', () => {
    const progress = levelProgress(mockProfile);
    expect(progress.remaining).toBe(260);
    expect(progress.fraction).toBeCloseTo((1240 - 750) / (1500 - 750));
  });

  it('is full at the top level and clamps odd data', () => {
    expect(levelProgress({ total_xp: 9000, level_xp_start: 5000, next_level_xp: null })).toEqual({
      fraction: 1,
      remaining: null,
    });
    expect(levelProgress({ total_xp: 10, level_xp_start: 100, next_level_xp: 200 }).fraction).toBe(
      0,
    );
    expect(levelProgress({ total_xp: 300, level_xp_start: 100, next_level_xp: 200 })).toEqual({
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
