import {
  levelForXp,
  levelProgress,
  pipStageForLevel,
  rewardForFocus,
  xpForLevel,
} from './progress';

describe('rewards', () => {
  it('pays 1 coin and 2 xp per full focus minute', () => {
    expect(rewardForFocus(25 * 60_000)).toEqual({ coins: 25, xp: 50 });
  });
  it('ignores partial minutes and negatives', () => {
    expect(rewardForFocus(59_999)).toEqual({ coins: 0, xp: 0 });
    expect(rewardForFocus(-5)).toEqual({ coins: 0, xp: 0 });
  });
});

describe('levels', () => {
  it('has the documented thresholds', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(399)).toBe(4);
    expect(levelForXp(400)).toBe(5);
    expect(levelForXp(2025)).toBe(10);
  });
  it('xpForLevel inverts levelForXp', () => {
    for (const level of [1, 2, 5, 10, 25]) expect(levelForXp(xpForLevel(level))).toBe(level);
  });
  it('reports progress within a level', () => {
    expect(levelProgress(0)).toBe(0);
    const mid = (xpForLevel(2) + xpForLevel(3)) / 2;
    expect(levelProgress(mid)).toBeCloseTo(0.5);
  });
});

describe('Pip evolution', () => {
  it('evolves at levels 5, 10 and 25', () => {
    expect([1, 4, 5, 9, 10, 24, 25, 40].map(pipStageForLevel)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
});
