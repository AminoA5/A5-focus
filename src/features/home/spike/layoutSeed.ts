import {
  blockedTiles,
  freeSpaceIsConnected,
  validatePlacement,
  type Placed,
  type Room,
} from '../domain';

/** SPIKE CODE — deterministic pseudo-furniture so every device renders the identical scene. */
/**
 * 12x12, not the 10x10 first proposed: at <=50% floor fill a 10x10 room only fits ~21-31 pieces of
 * this size, short of the ~40-sprite benchmark target (found by layoutSeed.test.ts).
 */
export const SPIKE_ROOM: Room = { width: 12, depth: 12 };

export type SpikeKind = {
  name: string;
  w: number;
  d: number;
  h: number;
  top: string;
  left: string;
  right: string;
};
export type SpikeItem = Placed & { kind: number };

export const SPIKE_KINDS: readonly SpikeKind[] = [
  { name: 'stool', w: 1, d: 1, h: 18, top: '#FFE9A8', left: '#E8D08A', right: '#D4BB74' },
  { name: 'plant', w: 1, d: 1, h: 34, top: '#CFF3E3', left: '#9FDCC0', right: '#7CC9A6' },
  { name: 'sofa', w: 2, d: 1, h: 26, top: '#BFE0FF', left: '#8CC8FF', right: '#6DB3FF' },
  { name: 'bookshelf', w: 1, d: 2, h: 56, top: '#E8D5B7', left: '#C9B38F', right: '#B39E7A' },
  { name: 'table', w: 2, d: 2, h: 20, top: '#FFD6DE', left: '#E7B4BF', right: '#D39AA7' },
  { name: 'long-shelf', w: 3, d: 1, h: 40, top: '#D6EAFF', left: '#AACDF5', right: '#8DB9EA' },
];

/** mulberry32: small, fast, deterministic. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Places up to `count` items by random attempts, never exceeding `maxFill` of the floor and
 * never sealing off a pocket of floor, so the companion can always walk everywhere free.
 */
export function generateLayout(
  seed: number,
  count: number,
  room: Room = SPIKE_ROOM,
  maxFill = 0.5,
): SpikeItem[] {
  const rand = mulberry32(seed);
  const items: SpikeItem[] = [];
  const budget = Math.floor(room.width * room.depth * maxFill);
  let used = 0;
  for (let attempt = 0; attempt < count * 60 && items.length < count; attempt++) {
    const kindIndex = Math.floor(rand() * SPIKE_KINDS.length);
    const kind = SPIKE_KINDS[kindIndex];
    if (!kind) continue;
    const rotated = rand() < 0.5 && kind.w !== kind.d;
    const w = rotated ? kind.d : kind.w;
    const d = rotated ? kind.w : kind.d;
    if (used + w * d > budget) continue;
    const candidate: SpikeItem = {
      id: `spike-${items.length}`,
      kind: kindIndex,
      x: Math.floor(rand() * (room.width - w + 1)),
      y: Math.floor(rand() * (room.depth - d + 1)),
      w,
      d,
    };
    if (
      validatePlacement(room, items, candidate).ok &&
      freeSpaceIsConnected(room, blockedTiles([...items, candidate]))
    ) {
      items.push(candidate);
      used += w * d;
    }
  }
  return items;
}
