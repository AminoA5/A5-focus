import type { Placed, Rect } from './layout';

/**
 * Painter's-algorithm ordering for ground-plane rectangles in a 2:1 isometric view.
 *
 * `isBehind(a, b)` is true when `a` must be drawn before `b`: a lies entirely on the
 * lower-x side of b (and does not sit wholly beyond b's far y edge), or entirely on the
 * lower-y side (and not wholly beyond b's far x edge). Pairs related by neither cannot
 * overlap on screen, so their relative order is free.
 *
 * Sorting is a topological sort (Kahn) of that relation, with a deterministic tie-break
 * on the far-corner depth then id. A comparator-based `Array.sort` is NOT safe here
 * because "behind" is only a partial order.
 */
export function isBehind(a: Rect, b: Rect): boolean {
  const aMaxX = a.x + a.w;
  const aMaxY = a.y + a.d;
  const bMaxX = b.x + b.w;
  const bMaxY = b.y + b.d;
  return (aMaxX <= b.x && a.y < bMaxY) || (aMaxY <= b.y && a.x < bMaxX);
}

export type SortResult<T> = {
  order: T[];
  /** Times the relation had no ready node (a cycle or overlapping items) and a fallback pick was used. */
  fallbacks: number;
};

const depthKey = (r: Rect) => r.x + r.w + (r.y + r.d);

export function sortForRenderDetailed<T extends Placed>(items: readonly T[]): SortResult<T> {
  const n = items.length;
  const indegree = new Array<number>(n).fill(0);
  const outgoing: number[][] = Array.from({ length: n }, () => []);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const a = items[i];
      const b = items[j];
      if (a && b && isBehind(a, b)) {
        outgoing[i]?.push(j);
        indegree[j] = (indegree[j] ?? 0) + 1;
      }
    }
  }

  const compare = (i: number, j: number) => {
    const a = items[i];
    const b = items[j];
    if (!a || !b) return 0;
    return depthKey(a) - depthKey(b) || a.id.localeCompare(b.id);
  };

  const remaining = new Set<number>(items.map((_, i) => i));
  const order: T[] = [];
  let fallbacks = 0;

  while (remaining.size > 0) {
    let pick = -1;
    for (const i of remaining) {
      if ((indegree[i] ?? 0) === 0 && (pick === -1 || compare(i, pick) < 0)) pick = i;
    }
    if (pick === -1) {
      fallbacks++;
      for (const i of remaining) if (pick === -1 || compare(i, pick) < 0) pick = i;
    }
    remaining.delete(pick);
    const chosen = items[pick];
    if (chosen) order.push(chosen);
    for (const j of outgoing[pick] ?? []) indegree[j] = (indegree[j] ?? 0) - 1;
  }
  return { order, fallbacks };
}

/** Back-to-front draw order. */
export function sortForRender<T extends Placed>(items: readonly T[]): T[] {
  return sortForRenderDetailed(items).order;
}

/** The front-most item covering tile (tx, ty), given items in back-to-front order. */
export function itemAtTile<T extends Placed>(
  sorted: readonly T[],
  tx: number,
  ty: number,
): T | undefined {
  for (let i = sorted.length - 1; i >= 0; i--) {
    const it = sorted[i];
    if (it && tx >= it.x && tx < it.x + it.w && ty >= it.y && ty < it.y + it.d) return it;
  }
  return undefined;
}
