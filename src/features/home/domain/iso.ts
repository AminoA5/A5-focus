/**
 * 2:1 isometric projection between grid space (tile units) and screen space (px).
 * Tile (gx, gy) is the diamond whose TOP vertex is gridToScreen(gx, gy); x grows down-right,
 * y grows down-left. Larger gx + gy is nearer the viewer.
 *
 * These functions carry the 'worklet' directive so a gesture running on the UI thread can
 * call them directly; they remain ordinary functions on the JS thread and in tests.
 */
export const TILE_W = 64;
export const TILE_H = 32;

export type ScreenPoint = { x: number; y: number };
export type GridPoint = { gx: number; gy: number };
export type Tile = { tx: number; ty: number };

export function gridToScreen(gx: number, gy: number, tileW = TILE_W, tileH = TILE_H): ScreenPoint {
  'worklet';
  return { x: ((gx - gy) * tileW) / 2, y: ((gx + gy) * tileH) / 2 };
}

export function screenToGrid(x: number, y: number, tileW = TILE_W, tileH = TILE_H): GridPoint {
  'worklet';
  const a = x / (tileW / 2);
  const b = y / (tileH / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
}

/** The tile containing a screen point (integer coordinates; may be outside the room). */
export function screenToTile(x: number, y: number, tileW = TILE_W, tileH = TILE_H): Tile {
  'worklet';
  const { gx, gy } = screenToGrid(x, y, tileW, tileH);
  return { tx: Math.floor(gx), ty: Math.floor(gy) };
}
