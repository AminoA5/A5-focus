import type { SkImage } from '@shopify/react-native-skia';

import { blockedTiles, sortForRender, type PathTile, type Placed } from '../domain';
import { SPIKE_KINDS, SPIKE_ROOM, generateLayout, type SpikeItem } from './layoutSeed';
import { COMPANION_FRAMES, makeBoxSprite, makeCompanionFrame, type Sprite } from './sprites';

/** SPIKE CODE — measurement helpers kept out of components so rendering stays pure. */

export const spriteKey = (kind: number, w: number, d: number) => `${kind}:${w}x${d}`;

export type SpriteSet = {
  sprites: Map<string, Sprite>;
  companionFrames: SkImage[];
  spriteGenMs: number;
  spritesOk: boolean;
};

/** Generates every kind in both orientations plus the companion frames, timing the whole job. */
export function buildSpriteSet(): SpriteSet {
  const t0 = performance.now();
  const sprites = new Map<string, Sprite>();
  let spritesOk = true;
  SPIKE_KINDS.forEach((kind, i) => {
    for (const [w, d] of [
      [kind.w, kind.d],
      [kind.d, kind.w],
    ] as const) {
      const key = spriteKey(i, w, d);
      if (sprites.has(key)) continue;
      const sprite = makeBoxSprite({ ...kind, w, d });
      if (sprite) sprites.set(key, sprite);
      else spritesOk = false;
    }
  });
  const companionFrames: SkImage[] = [];
  for (let i = 0; i < COMPANION_FRAMES; i++) {
    const frame = makeCompanionFrame(i);
    if (frame) companionFrames.push(frame);
    else spritesOk = false;
  }
  return { sprites, companionFrames, spriteGenMs: performance.now() - t0, spritesOk };
}

export function firstFreeTile(items: readonly Placed[]): PathTile {
  const blocked = blockedTiles(items);
  for (let x = 0; x < SPIKE_ROOM.width; x++) {
    for (let y = 0; y < SPIKE_ROOM.depth; y++) if (!blocked.has(`${x},${y}`)) return { x, y };
  }
  return { x: 0, y: 0 };
}

export function initialScene(
  seed: number,
  count: number,
): { items: SpikeItem[]; companion: PathTile } {
  const items = generateLayout(seed, count);
  return { items, companion: firstFreeTile(items) };
}

/** Mean milliseconds to depth-sort `items`, over `reps` repetitions (single runs are too noisy to trust). */
export function benchSort(items: readonly Placed[], reps = 50): number {
  const t0 = performance.now();
  for (let i = 0; i < reps; i++) sortForRender(items);
  return (performance.now() - t0) / reps;
}
