import type { Placed, Room } from './layout';

export type PathTile = { x: number; y: number };

export const tileKey = (x: number, y: number) => `${x},${y}`;

/** Set of "x,y" keys covered by items. */
export function blockedTiles(items: readonly Placed[]): Set<string> {
  const blocked = new Set<string>();
  for (const it of items) {
    for (let x = it.x; x < it.x + it.w; x++) {
      for (let y = it.y; y < it.y + it.d; y++) blocked.add(tileKey(x, y));
    }
  }
  return blocked;
}

const STEPS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/**
 * Shortest 4-neighbour path (BFS), start and goal inclusive, or null if unreachable.
 * The start tile may itself be blocked (a companion standing where furniture was just placed
 * can still walk out); the goal may not.
 */
export function findPath(
  room: Room,
  blocked: ReadonlySet<string>,
  start: PathTile,
  goal: PathTile,
): PathTile[] | null {
  const inside = (t: PathTile) => t.x >= 0 && t.y >= 0 && t.x < room.width && t.y < room.depth;
  if (!inside(start) || !inside(goal) || blocked.has(tileKey(goal.x, goal.y))) return null;

  const cameFrom = new Map<string, PathTile | null>([[tileKey(start.x, start.y), null]]);
  const queue: PathTile[] = [start];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (!cur) break;
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: PathTile[] = [];
      for (let t: PathTile | null | undefined = cur; t; t = cameFrom.get(tileKey(t.x, t.y)))
        path.push(t);
      return path.reverse();
    }
    for (const [dx, dy] of STEPS) {
      const next = { x: cur.x + dx, y: cur.y + dy };
      const k = tileKey(next.x, next.y);
      if (inside(next) && !blocked.has(k) && !cameFrom.has(k)) {
        cameFrom.set(k, cur);
        queue.push(next);
      }
    }
  }
  return null;
}

/** All tiles reachable from `start` over free tiles (flood fill). Empty if `start` is outside the room. */
export function reachableTiles(
  room: Room,
  blocked: ReadonlySet<string>,
  start: PathTile,
): Set<string> {
  const seen = new Set<string>();
  const inside = (t: PathTile) => t.x >= 0 && t.y >= 0 && t.x < room.width && t.y < room.depth;
  if (!inside(start)) return seen;
  seen.add(tileKey(start.x, start.y));
  const stack: PathTile[] = [start];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    for (const [dx, dy] of STEPS) {
      const next = { x: cur.x + dx, y: cur.y + dy };
      const k = tileKey(next.x, next.y);
      if (inside(next) && !blocked.has(k) && !seen.has(k)) {
        seen.add(k);
        stack.push(next);
      }
    }
  }
  return seen;
}

/** True when every free tile can reach every other (no sealed-off pockets). A fully blocked room counts as connected. */
export function freeSpaceIsConnected(room: Room, blocked: ReadonlySet<string>): boolean {
  let start: PathTile | null = null;
  let free = 0;
  for (let x = 0; x < room.width; x++) {
    for (let y = 0; y < room.depth; y++) {
      if (!blocked.has(tileKey(x, y))) {
        free++;
        start ??= { x, y };
      }
    }
  }
  if (!start) return true;
  return reachableTiles(room, blocked, start).size === free;
}
