import {
  blockedTiles,
  findPath,
  freeSpaceIsConnected,
  reachableTiles,
  tileKey,
} from './pathfinding';
import type { Placed, Room } from './layout';

const room: Room = { width: 5, depth: 5 };
const item = (id: string, x: number, y: number, w = 1, d = 1): Placed => ({ id, x, y, w, d });

describe('blockedTiles', () => {
  it('covers every tile of every footprint', () => {
    const b = blockedTiles([item('a', 1, 1, 2, 1)]);
    expect([...b].sort()).toEqual([tileKey(1, 1), tileKey(2, 1)].sort());
  });
});

describe('findPath', () => {
  it('returns just the start when already at the goal', () => {
    expect(findPath(room, new Set(), { x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([{ x: 2, y: 2 }]);
  });

  it('finds a shortest path on an empty room (Manhattan length)', () => {
    const p = findPath(room, new Set(), { x: 0, y: 0 }, { x: 4, y: 3 });
    expect(p).not.toBeNull();
    expect(p!).toHaveLength(4 + 3 + 1);
    expect(p![0]).toEqual({ x: 0, y: 0 });
    expect(p![p!.length - 1]).toEqual({ x: 4, y: 3 });
  });

  it('routes around furniture and never steps on a blocked tile', () => {
    const wall = blockedTiles([item('shelf', 2, 0, 1, 4)]);
    const p = findPath(room, wall, { x: 0, y: 0 }, { x: 4, y: 0 })!;
    expect(p).not.toBeNull();
    for (const t of p) expect(wall.has(tileKey(t.x, t.y))).toBe(false);
    expect(p.length).toBeGreaterThan(5);
  });

  it('returns null when the goal is sealed off, blocked, or outside the room', () => {
    const sealed = blockedTiles([item('a', 1, 0, 1, 5)]);
    expect(findPath(room, sealed, { x: 0, y: 0 }, { x: 4, y: 4 })).toBeNull();
    expect(
      findPath(room, blockedTiles([item('a', 3, 3)]), { x: 0, y: 0 }, { x: 3, y: 3 }),
    ).toBeNull();
    expect(findPath(room, new Set(), { x: 0, y: 0 }, { x: 9, y: 9 })).toBeNull();
  });

  it('lets a companion standing on a newly placed item walk out', () => {
    const blocked = blockedTiles([item('rug', 0, 0)]);
    expect(findPath(room, blocked, { x: 0, y: 0 }, { x: 1, y: 0 })).toHaveLength(2);
  });
});

describe('reachableTiles / freeSpaceIsConnected', () => {
  it('reaches every free tile in an empty room', () => {
    expect(reachableTiles(room, new Set(), { x: 0, y: 0 }).size).toBe(25);
    expect(freeSpaceIsConnected(room, new Set())).toBe(true);
  });

  it('detects a sealed-off pocket', () => {
    const wall = blockedTiles([item('a', 1, 0, 1, 5)]);
    expect(freeSpaceIsConnected(room, wall)).toBe(false);
    expect(reachableTiles(room, wall, { x: 0, y: 0 }).size).toBe(5);
  });

  it('treats a fully blocked room as connected and an outside start as unreachable', () => {
    expect(freeSpaceIsConnected(room, blockedTiles([item('a', 0, 0, 5, 5)]))).toBe(true);
    expect(reachableTiles(room, new Set(), { x: -1, y: 0 }).size).toBe(0);
  });
});
