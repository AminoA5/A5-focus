/** Axis-aligned footprint in tile units: `w` tiles along x, `d` tiles along y. */
export type Rect = { x: number; y: number; w: number; d: number };
export type Placed = Rect & { id: string };
export type Room = { width: number; depth: number };

export type Rotation = 0 | 1 | 2 | 3;

/** Footprint after rotation: quarter turns swap width and depth. */
export function rotatedFootprint(
  w: number,
  d: number,
  rotation: Rotation,
): { w: number; d: number } {
  return rotation % 2 === 1 ? { w: d, d: w } : { w, d };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;
}

export function insideRoom(room: Room, r: Rect): boolean {
  return r.x >= 0 && r.y >= 0 && r.x + r.w <= room.width && r.y + r.d <= room.depth;
}

export type PlacementResult =
  | { ok: true }
  | { ok: false; reason: 'out_of_bounds' }
  | { ok: false; reason: 'collision'; blockedBy: string };

/** Whether `candidate` may stand in `room` given `items`. The candidate's own id is ignored (moving). */
export function validatePlacement(
  room: Room,
  items: readonly Placed[],
  candidate: Placed,
): PlacementResult {
  if (!insideRoom(room, candidate)) return { ok: false, reason: 'out_of_bounds' };
  for (const other of items) {
    if (other.id !== candidate.id && rectsOverlap(candidate, other)) {
      return { ok: false, reason: 'collision', blockedBy: other.id };
    }
  }
  return { ok: true };
}
