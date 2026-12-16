import { blockedTiles, freeSpaceIsConnected, validatePlacement } from '../domain';
import { SPIKE_ROOM, generateLayout } from './layoutSeed';

describe('generateLayout', () => {
  it('is deterministic for a seed and differs across seeds', () => {
    expect(generateLayout(1, 30)).toEqual(generateLayout(1, 30));
    expect(generateLayout(1, 30)).not.toEqual(generateLayout(2, 30));
  });

  it('produces only valid, non-overlapping, in-bounds placements', () => {
    for (const seed of [1, 2, 3, 42, 1234]) {
      const items = generateLayout(seed, 40);
      items.forEach((it, i) => {
        const others = items.filter((_, j) => j !== i);
        expect(validatePlacement(SPIKE_ROOM, others, it)).toEqual({ ok: true });
      });
    }
  });

  it('respects the floor-fill budget so the companion can still walk', () => {
    const items = generateLayout(7, 200, SPIKE_ROOM, 0.5);
    expect(blockedTiles(items).size).toBeLessThanOrEqual(
      Math.floor(SPIKE_ROOM.width * SPIKE_ROOM.depth * 0.5),
    );
  });

  it('places roughly the requested number of items in the benchmark configuration', () => {
    const counts = [1, 2, 3, 4, 5].map((seed) => generateLayout(seed, 40).length);
    for (const c of counts) expect(c).toBeGreaterThanOrEqual(35);
  });

  it('never seals off a pocket of floor', () => {
    for (const seed of [1, 2, 3, 4, 5, 99]) {
      expect(freeSpaceIsConnected(SPIKE_ROOM, blockedTiles(generateLayout(seed, 40)))).toBe(true);
    }
  });
});
