import { PaintStyle, Skia, type SkImage } from '@shopify/react-native-skia';

import { TILE_H, TILE_W } from '../domain';

/**
 * SPIKE CODE — placeholder sprites generated at runtime so the renderer can be benchmarked
 * with real image draws before any art exists. Not product art.
 *
 * Each sprite is rendered once into an offscreen surface at 2x density and snapshotted to an
 * SkImage, which is then drawn like a loaded PNG would be.
 */
export const SPRITE_SCALE = 2;

export type BoxSpec = {
  w: number;
  d: number;
  h: number;
  top: string;
  left: string;
  right: string;
  /** Diagnostic only: use a GPU-backed offscreen surface (blank on the first Galaxy Tab run). */
  gpu?: boolean;
};

/**
 * Sprites are drawn on a CPU (raster) surface by default. That matches how loaded PNG art
 * behaves, and avoids images that live on a GPU texture owned by a different context, which
 * drew blank on the Galaxy Tab (ADR 0004).
 */
function makeSurface(width: number, height: number, gpu = false) {
  return gpu ? Skia.Surface.MakeOffscreen(width, height) : Skia.Surface.Make(width, height);
}

export type Sprite = {
  image: SkImage;
  /** Logical (1x) size of the sprite. */
  width: number;
  height: number;
  /** Where the footprint's ground top vertex sits inside the sprite (logical px). */
  anchorX: number;
  anchorY: number;
};

function poly(points: readonly (readonly [number, number])[]) {
  const builder = Skia.PathBuilder.Make();
  points.forEach(([x, y], i) => (i === 0 ? builder.moveTo(x, y) : builder.lineTo(x, y)));
  builder.close();
  return builder.build();
}

export function makeBoxSprite(spec: BoxSpec): Sprite | null {
  const { w, d, h } = spec;
  const width = ((w + d) * TILE_W) / 2 + 2;
  const height = ((w + d) * TILE_H) / 2 + h + 2;
  const surface = makeSurface(
    Math.ceil(width * SPRITE_SCALE),
    Math.ceil(height * SPRITE_SCALE),
    spec.gpu,
  );
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.scale(SPRITE_SCALE, SPRITE_SCALE);
  canvas.translate(1, 1);

  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const p0: [number, number] = [d * hw, 0]; // raised top vertex
  const p1: [number, number] = [p0[0] + w * hw, p0[1] + w * hh];
  const p2: [number, number] = [p1[0] - d * hw, p1[1] + d * hh];
  const p3: [number, number] = [p0[0] - d * hw, p0[1] + d * hh];
  const down = (p: [number, number]): [number, number] => [p[0], p[1] + h];

  const fill = Skia.Paint();
  fill.setAntiAlias(true);
  const edge = Skia.Paint();
  edge.setAntiAlias(true);
  edge.setStyle(PaintStyle.Stroke);
  edge.setStrokeWidth(1);
  edge.setColor(Skia.Color('rgba(11,27,51,0.28)'));

  const faces: [string, readonly (readonly [number, number])[]][] = [
    [spec.left, [p3, p2, down(p2), down(p3)]],
    [spec.right, [p2, p1, down(p1), down(p2)]],
    [spec.top, [p0, p1, p2, p3]],
  ];
  for (const [color, pts] of faces) {
    fill.setColor(Skia.Color(color));
    const path = poly(pts);
    canvas.drawPath(path, fill);
    canvas.drawPath(path, edge);
  }
  surface.flush();
  const image = surface.makeImageSnapshot();
  return { image, width, height, anchorX: d * hw + 1, anchorY: h + 1 };
}

/** Companion placeholder: a round blob that bobs; 4 frames. Footprint 1x1, anchored at its feet. */
export const COMPANION_FRAMES = 4;
export const COMPANION_SIZE = { width: 30, height: 34 };

export function makeCompanionFrame(frame: number): SkImage | null {
  const { width, height } = COMPANION_SIZE;
  const surface = makeSurface(width * SPRITE_SCALE, height * SPRITE_SCALE);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.scale(SPRITE_SCALE, SPRITE_SCALE);
  const bob = Math.sin((frame / COMPANION_FRAMES) * Math.PI * 2) * 2;
  const paint = Skia.Paint();
  paint.setAntiAlias(true);

  paint.setColor(Skia.Color('rgba(11,27,51,0.18)'));
  canvas.drawOval(Skia.XYWHRect(6, height - 7, 18, 6), paint);
  paint.setColor(Skia.Color('#FFFFFF'));
  canvas.drawCircle(15, 19 - bob, 12, paint);
  paint.setColor(Skia.Color('#BFE0FF'));
  canvas.drawCircle(15, 22 - bob, 9, paint);
  paint.setColor(Skia.Color('#FFFFFF'));
  canvas.drawCircle(15, 19 - bob, 8, paint);
  paint.setColor(Skia.Color('#0B1B33'));
  canvas.drawCircle(11.5, 17 - bob, 1.6, paint);
  canvas.drawCircle(18.5, 17 - bob, 1.6, paint);
  paint.setColor(Skia.Color('#FFD6DE'));
  canvas.drawCircle(9, 21 - bob, 2, paint);
  canvas.drawCircle(21, 21 - bob, 2, paint);

  surface.flush();
  return surface.makeImageSnapshot();
}
