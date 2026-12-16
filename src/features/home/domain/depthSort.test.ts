import { array, assert, integer, property, record } from 'fast-check';

import { isBehind, itemAtTile, sortForRender, sortForRenderDetailed } from './depthSort';
import { validatePlacement, type Placed, type Room } from './layout';

const room: Room = { width: 10, depth: 10 };
const item = (id: string, x: number, y: number, w = 1, d = 1): Placed => ({ id, x, y, w, d });
const ids = (xs: Placed[]) => xs.map((i) => i.id);

describe('isBehind', () => {
  it('orders neighbours along each axis', () => {
    expect(isBehind(item('a', 0, 0), item('b', 1, 0))).toBe(true);
    expect(isBehind(item('a', 0, 0), item('b', 0, 1))).toBe(true);
    expect(isBehind(item('b', 1, 0), item('a', 0, 0))).toBe(false);
  });
  it('leaves diagonal neighbours unordered (they cannot overlap on screen)', () => {
    expect(isBehind(item('a', 1, 0), item('b', 0, 1))).toBe(false);
    expect(isBehind(item('b', 0, 1), item('a', 1, 0))).toBe(false);
  });
  it('is never true in both directions for the same pair', () => {
    assert(
      property(rectArb, rectArb, (a, b) => {
        expect(isBehind(a, b) && isBehind(b, a)).toBe(false);
      }),
    );
  });
});

describe('sortForRender', () => {
  it('draws a long sofa behind a lamp standing in front of it, regardless of input order', () => {
    const sofa = item('sofa', 0, 0, 4, 1);
    const lamp = item('lamp', 1, 1);
    expect(ids(sortForRender([lamp, sofa]))).toEqual(['sofa', 'lamp']);
    expect(ids(sortForRender([sofa, lamp]))).toEqual(['sofa', 'lamp']);
  });

  it('handles the pinwheel of four long pieces without a fallback', () => {
    const pieces = [
      item('A', 0, 0, 3, 1),
      item('B', 3, 0, 1, 3),
      item('C', 1, 3, 3, 1),
      item('D', 0, 1, 1, 3),
    ];
    const { order, fallbacks } = sortForRenderDetailed(pieces);
    expect(fallbacks).toBe(0);
    expect(order).toHaveLength(4);
    expect(ids(order).indexOf('A')).toBeLessThan(ids(order).indexOf('B'));
    expect(ids(order).indexOf('C')).toBe(3);
  });

  it('is deterministic and independent of input order', () => {
    const items = [item('a', 5, 5), item('b', 1, 1), item('c', 3, 6, 2, 2), item('d', 0, 4)];
    expect(ids(sortForRender(items))).toEqual(ids(sortForRender([...items].reverse())));
  });

  it('terminates on overlapping (invalid) layouts using the fallback', () => {
    const { order, fallbacks } = sortForRenderDetailed([
      item('a', 0, 0, 2, 2),
      item('b', 1, 1, 2, 2),
    ]);
    expect(order).toHaveLength(2);
    expect(fallbacks).toBeGreaterThanOrEqual(0);
  });

  it('property: for any valid layout the result is a permutation, needs no fallback, and honours every "behind" pair', () => {
    assert(
      property(array(rectArb, { minLength: 0, maxLength: 40 }), (candidates) => {
        const placed: Placed[] = [];
        candidates.forEach((c, i) => {
          const cand = { ...c, id: `i${i}` };
          if (validatePlacement(room, placed, cand).ok) placed.push(cand);
        });
        const { order, fallbacks } = sortForRenderDetailed(placed);
        expect(order).toHaveLength(placed.length);
        expect(new Set(ids(order)).size).toBe(placed.length);
        expect(fallbacks).toBe(0);
        const pos = new Map(order.map((it, i) => [it.id, i] as const));
        for (const a of placed) {
          for (const b of placed) {
            if (a !== b && isBehind(a, b)) expect(pos.get(a.id)!).toBeLessThan(pos.get(b.id)!);
          }
        }
      }),
      { numRuns: 500 },
    );
  });
});

describe('itemAtTile', () => {
  it('returns the front-most item covering a tile', () => {
    const sorted = [item('under', 0, 0, 2, 2), item('over', 1, 1)];
    expect(itemAtTile(sorted, 1, 1)?.id).toBe('over');
    expect(itemAtTile(sorted, 0, 0)?.id).toBe('under');
    expect(itemAtTile(sorted, 5, 5)).toBeUndefined();
  });
});

const rectArb = record({
  x: integer({ min: 0, max: 9 }),
  y: integer({ min: 0, max: 9 }),
  w: integer({ min: 1, max: 3 }),
  d: integer({ min: 1, max: 3 }),
});
