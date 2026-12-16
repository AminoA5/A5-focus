import { Canvas, Group, Image, Path, Skia, type SkImage } from '@shopify/react-native-skia';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useLatest } from '@/shared/useLatest';

import {
  blockedTiles,
  findPath,
  gridToScreen,
  itemAtTile,
  screenToTile,
  sortForRender,
  tileKey,
  validatePlacement,
  type PathTile,
  type Placed,
} from '../domain';
import { SPIKE_ROOM, type SpikeItem } from './layoutSeed';
import { COMPANION_FRAMES, COMPANION_SIZE } from './sprites';
import { benchSort, buildSpriteSet, initialScene, spriteKey } from './spikeSetup';

/**
 * SPIKE CODE (Phase 0, spike a) — measures whether a declarative Skia scene of ~40 sprites
 * with drag-to-snap and a depth-sorted animated companion holds frame rate on real devices.
 *
 * It uses the real domain code (iso math, placement validation, depth sort, pathfinding).
 * Sprites are placeholder boxes generated at runtime, drawn as images like loaded art would be.
 */
const WALL_H = 120;
const STEP_MS = 450;
const COMPANION_ID = 'companion';
const GHOST_OK = 'rgba(46,189,133,0.45)';
const GHOST_BAD = 'rgba(240,80,110,0.45)';

export type SceneMetrics = {
  sortMs: number;
  spriteGenMs: number;
  items: number;
  spritesOk: boolean;
};

type Props = {
  itemCount: number;
  companionEnabled: boolean;
  seed: number;
  onMetrics: (m: SceneMetrics) => void;
  /** Diagnostics: set false to leave the touch/drag gesture off. Default true. */
  interactive?: boolean;
  /** Diagnostics: called from effects and handlers (never during render) with short progress notes. */
  trace?: (message: string) => void;
};

export function RoomSpikeScene({
  itemCount,
  companionEnabled,
  seed,
  onMetrics,
  interactive = true,
  trace,
}: Props) {
  const { width: windowWidth } = useWindowDimensions();
  const room = SPIKE_ROOM;

  const sceneW = (room.width + room.depth) * 32;
  const sceneH = (room.width + room.depth) * 16 + WALL_H;
  const canvasW = windowWidth - 24;
  const scale = canvasW / sceneW;
  const canvasH = Math.ceil(sceneH * scale);
  const originX = room.depth * 32;
  const originY = WALL_H;

  // ---- placeholder sprites (generated once) ------------------------------------------------
  const [{ sprites, companionFrames, spriteGenMs, spritesOk }] = useState(buildSpriteSet);

  // ---- layout state (the parent remounts this component with a new key to change seed/count) --
  const [initial] = useState(() => initialScene(seed, itemCount));
  const [items, setItems] = useState<SpikeItem[]>(initial.items);
  const itemsRef = useLatest(items);

  const [drag, setDrag] = useState<{ id: string } | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number; valid: boolean } | null>(null);
  const dragRef = useLatest(drag);
  const ghostRef = useLatest(ghost);

  const [companionTile, setCompanionTile] = useState<PathTile>(initial.companion);
  const companionRef = useLatest(companionTile);

  // ---- depth-sorted draw list -------------------------------------------------------------
  const sorted = useMemo(() => {
    const list: SpikeItem[] = items.filter((i) => i.id !== drag?.id);
    if (companionEnabled) {
      list.push({ id: COMPANION_ID, kind: -1, x: companionTile.x, y: companionTile.y, w: 1, d: 1 });
    }
    return sortForRender(list);
  }, [items, drag?.id, companionEnabled, companionTile]);

  useEffect(() => {
    onMetrics({ sortMs: benchSort(sorted), spriteGenMs, items: items.length, spritesOk });
  }, [sorted, spriteGenMs, items.length, spritesOk, onMetrics]);

  useEffect(() => {
    trace?.(`scene mounted (${items.length} items, interactive=${String(interactive)})`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report once, at mount
  }, []);

  // ---- static geometry --------------------------------------------------------------------
  const geometry = useMemo(() => {
    const at = (gx: number, gy: number) => {
      const p = gridToScreen(gx, gy);
      return [p.x + originX, p.y + originY] as const;
    };
    const quad = (pts: readonly (readonly [number, number])[]) => {
      const b = Skia.PathBuilder.Make();
      pts.forEach(([x, y], i) => (i === 0 ? b.moveTo(x, y) : b.lineTo(x, y)));
      return b.close().build();
    };
    const lift = ([x, y]: readonly [number, number]) => [x, y - WALL_H] as const;
    const top = at(0, 0);
    const left = at(0, room.depth);
    const right = at(room.width, 0);
    const checkerA = Skia.PathBuilder.Make();
    const checkerB = Skia.PathBuilder.Make();
    for (let x = 0; x < room.width; x++) {
      for (let y = 0; y < room.depth; y++) {
        const b = (x + y) % 2 === 0 ? checkerA : checkerB;
        const [ax, ay] = at(x, y);
        const [bx, by] = at(x + 1, y);
        const [cx, cy] = at(x + 1, y + 1);
        const [dx, dy] = at(x, y + 1);
        b.moveTo(ax, ay).lineTo(bx, by).lineTo(cx, cy).lineTo(dx, dy).close();
      }
    }
    return {
      wallL: quad([top, left, lift(left), lift(top)]),
      wallR: quad([top, right, lift(right), lift(top)]),
      floorA: checkerA.build(),
      floorB: checkerB.build(),
    };
  }, [room.depth, room.width, originX, originY]);

  const ghostPath = useMemo(() => {
    if (!ghost || !drag) return null;
    const it = items.find((i) => i.id === drag.id);
    if (!it) return null;
    const pt = (gx: number, gy: number) => {
      const p = gridToScreen(gx, gy);
      return [p.x + originX, p.y + originY] as const;
    };
    const [a, b, c, d] = [
      pt(ghost.x, ghost.y),
      pt(ghost.x + it.w, ghost.y),
      pt(ghost.x + it.w, ghost.y + it.d),
      pt(ghost.x, ghost.y + it.d),
    ];
    return Skia.PathBuilder.Make()
      .moveTo(a[0], a[1])
      .lineTo(b[0], b[1])
      .lineTo(c[0], c[1])
      .lineTo(d[0], d[1])
      .close()
      .build();
  }, [ghost, drag, items, originX, originY]);

  // ---- drag (UI-thread gesture, JS commits) -----------------------------------------------
  const fx = useSharedValue(0);
  const fy = useSharedValue(0);
  const offX = useSharedValue(0);
  const offY = useSharedValue(0);
  const grabX = useSharedValue(0);
  const grabY = useSharedValue(0);
  const lastTx = useSharedValue(-999);
  const lastTy = useSharedValue(-999);

  const solidItems = useCallback((): Placed[] => {
    const list: Placed[] = [...itemsRef.current];
    // The companion blocks placement so furniture is never dropped on top of it.
    list.push({
      id: COMPANION_ID,
      x: companionRef.current.x,
      y: companionRef.current.y,
      w: 1,
      d: 1,
    });
    return list;
  }, [itemsRef, companionRef]);

  const beginDrag = useCallback(
    (sx: number, sy: number) => {
      const { tx, ty } = screenToTile(sx, sy);
      trace?.('drag begin reached JS');
      const hit = itemAtTile(sortForRender(itemsRef.current), tx, ty);
      if (!hit) return;
      const spr = sprites.get(spriteKey((hit as SpikeItem).kind, hit.w, hit.d));
      if (!spr) return;
      const p = gridToScreen(hit.x, hit.y);
      offX.set(sx - (p.x - spr.anchorX));
      offY.set(sy - (p.y - spr.anchorY));
      grabX.set(tx - hit.x);
      grabY.set(ty - hit.y);
      lastTx.set(hit.x);
      lastTy.set(hit.y);
      fx.set(sx);
      fy.set(sy);
      setDrag({ id: hit.id });
      setGhost({ x: hit.x, y: hit.y, valid: true });
    },
    [sprites, itemsRef, offX, offY, grabX, grabY, lastTx, lastTy, fx, fy, trace],
  );

  const hover = useCallback(
    (tx: number, ty: number) => {
      const current = dragRef.current;
      if (!current) return;
      trace?.('drag hover reached JS');
      const it = itemsRef.current.find((i) => i.id === current.id);
      if (!it) return;
      const result = validatePlacement(room, solidItems(), { ...it, x: tx, y: ty });
      setGhost({ x: tx, y: ty, valid: result.ok });
    },
    [room, solidItems, dragRef, itemsRef, trace],
  );

  const endDrag = useCallback(() => {
    trace?.('drag end reached JS');
    const current = dragRef.current;
    const g = ghostRef.current;
    if (current && g?.valid) {
      setItems((prev) => prev.map((i) => (i.id === current.id ? { ...i, x: g.x, y: g.y } : i)));
    }
    setGhost(null);
    setDrag(null);
  }, [dragRef, ghostRef, trace]);

  const pan = usePanGesture({
    minDistance: 1,
    onBegin: (e) => {
      'worklet';
      const sx = e.x / scale - originX;
      const sy = e.y / scale - originY;
      scheduleOnRN(beginDrag, sx, sy);
    },
    onUpdate: (e) => {
      'worklet';
      const sx = e.x / scale - originX;
      const sy = e.y / scale - originY;
      fx.set(sx);
      fy.set(sy);
      const t = screenToTile(sx, sy);
      const tx = t.tx - grabX.get();
      const ty = t.ty - grabY.get();
      if (tx !== lastTx.get() || ty !== lastTy.get()) {
        lastTx.set(tx);
        lastTy.set(ty);
        scheduleOnRN(hover, tx, ty);
      }
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(endDrag);
    },
  });

  const dragTransform = useDerivedValue(() => [
    { translateX: fx.get() - offX.get() + originX },
    { translateY: fy.get() - offY.get() + originY },
  ]);

  // ---- companion walking ------------------------------------------------------------------
  const cgx = useSharedValue(companionTile.x + 0.5);
  const cgy = useSharedValue(companionTile.y + 0.5);
  const frame = useSharedValue(0);

  useEffect(() => {
    frame.set(
      withRepeat(withTiming(COMPANION_FRAMES, { duration: 700, easing: Easing.linear }), -1, false),
    );
  }, [frame]);

  useEffect(() => {
    if (!companionEnabled) return;
    let path: PathTile[] = [];
    const timer = setInterval(() => {
      const blocked = blockedTiles(itemsRef.current);
      const here = companionRef.current;
      if (path.length === 0) {
        const goal = {
          x: Math.floor(Math.random() * room.width),
          y: Math.floor(Math.random() * room.depth),
        };
        path = findPath(room, blocked, here, goal)?.slice(1) ?? [];
      }
      const next = path.shift();
      if (!next) return;
      if (blocked.has(tileKey(next.x, next.y))) {
        path = [];
        return;
      }
      trace?.('companion step');
      setCompanionTile(next);
      cgx.set(withTiming(next.x + 0.5, { duration: STEP_MS, easing: Easing.linear }));
      cgy.set(withTiming(next.y + 0.5, { duration: STEP_MS, easing: Easing.linear }));
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [companionEnabled, room, cgx, cgy, itemsRef, companionRef, trace]);

  // ---- render -----------------------------------------------------------------------------
  const dragged = drag ? items.find((i) => i.id === drag.id) : undefined;
  const dragSprite = dragged
    ? sprites.get(spriteKey(dragged.kind, dragged.w, dragged.d))
    : undefined;

  const content = (
    <View collapsable={false} style={{ width: canvasW, height: canvasH, alignSelf: 'center' }}>
      <Canvas style={{ width: canvasW, height: canvasH }}>
        <Group transform={[{ scale }]}>
          <Path path={geometry.wallL} color="#D6EAFF" />
          <Path path={geometry.wallR} color="#EAF4FF" />
          <Path path={geometry.floorA} color="#FFFFFF" />
          <Path path={geometry.floorB} color="#F0F7FF" />
          {ghostPath && drag && ghost ? (
            <Path path={ghostPath} color={ghost.valid ? GHOST_OK : GHOST_BAD} />
          ) : null}
          {sorted.map((it) => {
            if (it.id === COMPANION_ID) {
              return (
                <CompanionSprite
                  key={it.id}
                  frames={companionFrames}
                  cgx={cgx}
                  cgy={cgy}
                  frame={frame}
                  originX={originX}
                  originY={originY}
                />
              );
            }
            const spr = sprites.get(spriteKey(it.kind, it.w, it.d));
            if (!spr) return null;
            const p = gridToScreen(it.x, it.y);
            return (
              <Image
                key={it.id}
                image={spr.image}
                x={p.x + originX - spr.anchorX}
                y={p.y + originY - spr.anchorY}
                width={spr.width}
                height={spr.height}
              />
            );
          })}
          {dragSprite ? (
            <Group transform={dragTransform}>
              <Image
                image={dragSprite.image}
                x={0}
                y={0}
                width={dragSprite.width}
                height={dragSprite.height}
              />
            </Group>
          ) : null}
        </Group>
      </Canvas>
    </View>
  );

  return interactive ? <GestureDetector gesture={pan}>{content}</GestureDetector> : content;
}

function CompanionSprite(props: {
  frames: SkImage[];
  cgx: SharedValue<number>;
  cgy: SharedValue<number>;
  frame: SharedValue<number>;
  originX: number;
  originY: number;
}) {
  const { frames, cgx, cgy, frame, originX, originY } = props;
  const transform = useDerivedValue(() => {
    const p = gridToScreen(cgx.get(), cgy.get());
    return [
      { translateX: p.x + originX - COMPANION_SIZE.width / 2 },
      { translateY: p.y + originY - COMPANION_SIZE.height + 2 },
    ];
  });
  return (
    <Group transform={transform}>
      {frames.map((image, i) => (
        <CompanionFrame key={i} index={i} image={image} frame={frame} />
      ))}
    </Group>
  );
}

function CompanionFrame({
  index,
  image,
  frame,
}: {
  index: number;
  image: SkImage;
  frame: SharedValue<number>;
}) {
  const opacity = useDerivedValue(() =>
    Math.floor(frame.get()) % COMPANION_FRAMES === index ? 1 : 0,
  );
  return (
    <Image
      image={image}
      x={0}
      y={0}
      width={COMPANION_SIZE.width}
      height={COMPANION_SIZE.height}
      opacity={opacity}
    />
  );
}
