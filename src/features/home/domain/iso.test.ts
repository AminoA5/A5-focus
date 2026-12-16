import { assert, double, integer, property } from 'fast-check';

import { TILE_H, TILE_W, gridToScreen, screenToGrid, screenToTile } from './iso';

describe('isometric projection', () => {
  it('puts the origin tile top vertex at the screen origin and steps down-right / down-left', () => {
    expect(gridToScreen(0, 0)).toEqual({ x: 0, y: 0 });
    expect(gridToScreen(1, 0)).toEqual({ x: TILE_W / 2, y: TILE_H / 2 });
    expect(gridToScreen(0, 1)).toEqual({ x: -TILE_W / 2, y: TILE_H / 2 });
  });

  it('round-trips grid → screen → grid', () => {
    assert(
      property(
        double({ min: -50, max: 50, noNaN: true }),
        double({ min: -50, max: 50, noNaN: true }),
        (gx, gy) => {
          const s = gridToScreen(gx, gy);
          const g = screenToGrid(s.x, s.y);
          expect(g.gx).toBeCloseTo(gx, 6);
          expect(g.gy).toBeCloseTo(gy, 6);
        },
      ),
    );
  });

  it('maps the centre of every tile back to that tile', () => {
    assert(
      property(integer({ min: -20, max: 20 }), integer({ min: -20, max: 20 }), (tx, ty) => {
        const c = gridToScreen(tx + 0.5, ty + 0.5);
        expect(screenToTile(c.x, c.y)).toEqual({ tx, ty });
      }),
    );
  });

  it('keeps points just inside a tile diamond in that tile', () => {
    const top = gridToScreen(3, 2);
    expect(screenToTile(top.x, top.y + 1)).toEqual({ tx: 3, ty: 2 });
  });
});
