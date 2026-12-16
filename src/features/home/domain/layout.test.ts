import {
  insideRoom,
  rectsOverlap,
  rotatedFootprint,
  validatePlacement,
  type Placed,
  type Room,
} from './layout';

const room: Room = { width: 10, depth: 10 };
const item = (id: string, x: number, y: number, w = 1, d = 1): Placed => ({ id, x, y, w, d });

describe('rotatedFootprint', () => {
  it('swaps width and depth on quarter turns only', () => {
    expect(rotatedFootprint(2, 1, 0)).toEqual({ w: 2, d: 1 });
    expect(rotatedFootprint(2, 1, 1)).toEqual({ w: 1, d: 2 });
    expect(rotatedFootprint(2, 1, 2)).toEqual({ w: 2, d: 1 });
    expect(rotatedFootprint(2, 1, 3)).toEqual({ w: 1, d: 2 });
  });
});

describe('rectsOverlap', () => {
  it('treats edge-adjacent rects as NOT overlapping', () => {
    expect(rectsOverlap(item('a', 0, 0, 2, 2), item('b', 2, 0))).toBe(false);
    expect(rectsOverlap(item('a', 0, 0, 2, 2), item('b', 0, 2))).toBe(false);
  });
  it('detects overlap including containment and partial overlap', () => {
    expect(rectsOverlap(item('a', 0, 0, 3, 3), item('b', 1, 1))).toBe(true);
    expect(rectsOverlap(item('a', 0, 0, 2, 2), item('b', 1, 1, 2, 2))).toBe(true);
  });
});

describe('insideRoom', () => {
  it('accepts items flush against every wall and rejects anything past them', () => {
    expect(insideRoom(room, item('a', 0, 0))).toBe(true);
    expect(insideRoom(room, item('a', 9, 9))).toBe(true);
    expect(insideRoom(room, item('a', 8, 8, 2, 2))).toBe(true);
    expect(insideRoom(room, item('a', 9, 9, 2, 1))).toBe(false);
    expect(insideRoom(room, item('a', -1, 0))).toBe(false);
    expect(insideRoom(room, item('a', 0, 10))).toBe(false);
  });
});

describe('validatePlacement', () => {
  const sofa = item('sofa', 2, 2, 3, 1);

  it('allows free space', () => {
    expect(validatePlacement(room, [sofa], item('lamp', 6, 6))).toEqual({ ok: true });
  });
  it('rejects out of bounds before checking collisions', () => {
    expect(validatePlacement(room, [sofa], item('lamp', 10, 0))).toEqual({
      ok: false,
      reason: 'out_of_bounds',
    });
  });
  it('reports which item blocks a collision', () => {
    expect(validatePlacement(room, [sofa], item('lamp', 3, 2))).toEqual({
      ok: false,
      reason: 'collision',
      blockedBy: 'sofa',
    });
  });
  it('ignores the candidate itself so an item can move within its own footprint', () => {
    expect(validatePlacement(room, [sofa], { ...sofa, x: 3 })).toEqual({ ok: true });
  });
});
