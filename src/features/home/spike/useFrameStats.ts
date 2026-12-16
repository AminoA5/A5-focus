import { useCallback, useEffect, useRef, useState } from 'react';
import { scheduleOnRN } from 'react-native-worklets';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';

/**
 * SPIKE CODE — frame-time measurement on both threads.
 *
 * UI thread: Reanimated's per-frame callback. JS thread: a requestAnimationFrame loop.
 * "Jank" = a frame gap over JANK_MS (about 1.5 frames at 60 Hz; still meaningful at 120 Hz).
 * Numbers are reported once a second and also accumulated for a whole-run summary.
 */
export const JANK_MS = 25;

export type ThreadStats = { fps: number; jankPct: number; worstMs: number };
export type RunSummary = { frames: number; jankFrames: number; worstMs: number; seconds: number };
const EMPTY: RunSummary = { frames: 0, jankFrames: 0, worstMs: 0, seconds: 0 };

export function useFrameStats() {
  const [ui, setUi] = useState<ThreadStats | null>(null);
  const [js, setJs] = useState<ThreadStats | null>(null);
  const uiTotal = useRef<RunSummary>({ ...EMPTY });
  const jsTotal = useRef<RunSummary>({ ...EMPTY });

  const frames = useSharedValue(0);
  const jank = useSharedValue(0);
  const worst = useSharedValue(0);
  const elapsed = useSharedValue(0);

  const reportUi = useCallback((f: number, j: number, w: number, ms: number) => {
    setUi({ fps: (f * 1000) / ms, jankPct: (j / f) * 100, worstMs: w });
    const t = uiTotal.current;
    uiTotal.current = {
      frames: t.frames + f,
      jankFrames: t.jankFrames + j,
      worstMs: Math.max(t.worstMs, w),
      seconds: t.seconds + ms / 1000,
    };
  }, []);

  useFrameCallback((info) => {
    const dt = info.timeSincePreviousFrame;
    if (dt === null || dt === undefined) return;
    frames.set(frames.get() + 1);
    elapsed.set(elapsed.get() + dt);
    if (dt > JANK_MS) jank.set(jank.get() + 1);
    if (dt > worst.get()) worst.set(dt);
    if (elapsed.get() >= 1000) {
      scheduleOnRN(reportUi, frames.get(), jank.get(), worst.get(), elapsed.get());
      frames.set(0);
      jank.set(0);
      worst.set(0);
      elapsed.set(0);
    }
  });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let f = 0;
    let j = 0;
    let w = 0;
    let ms = 0;
    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      f++;
      ms += dt;
      if (dt > JANK_MS) j++;
      if (dt > w) w = dt;
      if (ms >= 1000) {
        setJs({ fps: (f * 1000) / ms, jankPct: (j / f) * 100, worstMs: w });
        const t = jsTotal.current;
        jsTotal.current = {
          frames: t.frames + f,
          jankFrames: t.jankFrames + j,
          worstMs: Math.max(t.worstMs, w),
          seconds: t.seconds + ms / 1000,
        };
        f = j = w = ms = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const resetTotals = useCallback(() => {
    uiTotal.current = { ...EMPTY };
    jsTotal.current = { ...EMPTY };
  }, []);

  return { ui, js, uiTotal, jsTotal, resetTotals };
}
