import { useEffect, useRef, type RefObject } from 'react';

/**
 * A ref that always holds the latest value, updated after each commit. Lets long-lived
 * callbacks (gestures, timers) read current state without being recreated.
 * The ref is only meaningful to read from callbacks and effects, never during render.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}
