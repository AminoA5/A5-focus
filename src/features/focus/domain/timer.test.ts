import { Arbitrary, array, assert, constantFrom, integer, property, tuple } from 'fast-check';

import {
  POMODORO,
  elapsedInPhase,
  reduceTimer,
  remainingInPhase,
  totalFocusedMs,
  type ActiveTimer,
  type TimerEvent,
  type TimerState,
} from './timer';

const MIN = 60_000;
const T0 = 1_700_000_000_000;
const active = (s: TimerState): ActiveTimer => {
  if (s.status === 'idle') throw new Error('expected an active timer');
  return s;
};
const run = (events: TimerEvent[], from: TimerState = { status: 'idle' }) =>
  events.reduce(reduceTimer, from);

describe('timer basics', () => {
  it('starts a focus phase with the configured duration', () => {
    const s = active(run([{ type: 'start', now: T0, config: POMODORO }]));
    expect(s).toMatchObject({ status: 'running', phase: 'focus', cycle: 1, durationMs: 25 * MIN });
    expect(remainingInPhase(s, T0 + 5 * MIN)).toBe(20 * MIN);
  });

  it('ignores start when already active and every other event when idle', () => {
    const running = run([{ type: 'start', now: T0, config: POMODORO }]);
    expect(reduceTimer(running, { type: 'start', now: T0 + 1, config: POMODORO })).toBe(running);
    expect(reduceTimer({ status: 'idle' }, { type: 'pause', now: T0 })).toEqual({ status: 'idle' });
  });

  it('excludes paused time from elapsed time', () => {
    const s = active(
      run([
        { type: 'start', now: T0, config: POMODORO },
        { type: 'pause', now: T0 + 10 * MIN },
        { type: 'resume', now: T0 + 60 * MIN },
      ]),
    );
    expect(remainingInPhase(s, T0 + 65 * MIN)).toBe(10 * MIN); // 25 - (10 + 5)
  });

  it('does not advance while paused, however long the pause lasts', () => {
    const s = active(
      run([
        { type: 'start', now: T0, config: POMODORO },
        { type: 'pause', now: T0 + 10 * MIN },
        { type: 'tick', now: T0 + 500 * MIN },
      ]),
    );
    expect(s.status).toBe('paused');
    expect(elapsedInPhase(s, T0 + 500 * MIN)).toBe(10 * MIN);
  });
});

describe('suspension (the app was not running when the phase ended)', () => {
  it('completes at the exact scheduled instant, not the late tick time', () => {
    const s = active(
      run([
        { type: 'start', now: T0, config: POMODORO },
        { type: 'tick', now: T0 + 40 * MIN }, // woke 15 min late
      ]),
    );
    expect(s.status).toBe('phaseDone');
    expect(s.phaseEndedAt).toBe(T0 + 25 * MIN);
    expect(totalFocusedMs(s, T0 + 40 * MIN)).toBe(25 * MIN); // not 40
  });

  it('settles before a pause that arrives after the phase already ended', () => {
    const s = active(
      run([
        { type: 'start', now: T0, config: POMODORO },
        { type: 'pause', now: T0 + 30 * MIN },
      ]),
    );
    expect(s.status).toBe('phaseDone');
    expect(s.phaseEndedAt).toBe(T0 + 25 * MIN);
  });
});

describe('cycles', () => {
  it('alternates focus and break and grants a long break after every 4th focus phase', () => {
    let now = T0;
    let s: TimerState = reduceTimer({ status: 'idle' }, { type: 'start', now, config: POMODORO });
    const breaks: number[] = [];
    for (let i = 0; i < 4; i++) {
      now += 25 * MIN;
      s = reduceTimer(s, { type: 'tick', now });
      s = reduceTimer(s, { type: 'advance', now });
      breaks.push(active(s).durationMs);
      now += active(s).durationMs;
      s = reduceTimer(s, { type: 'tick', now });
      s = reduceTimer(s, { type: 'advance', now });
    }
    expect(breaks).toEqual([5 * MIN, 5 * MIN, 5 * MIN, 15 * MIN]);
    expect(active(s)).toMatchObject({ phase: 'focus', cycle: 5, focusedMs: 100 * MIN });
  });

  it('does not count break time as focus time', () => {
    let s: TimerState = run([{ type: 'start', now: T0, config: POMODORO }]);
    s = run(
      [
        { type: 'tick', now: T0 + 25 * MIN },
        { type: 'advance', now: T0 + 25 * MIN },
        { type: 'tick', now: T0 + 28 * MIN },
      ],
      s,
    );
    expect(active(s).phase).toBe('break');
    expect(totalFocusedMs(s, T0 + 28 * MIN)).toBe(25 * MIN);
  });
});

describe('clock anomalies', () => {
  it('never reports negative elapsed time if the clock moves backwards, and counts the anomaly', () => {
    const s = active(
      run([
        { type: 'start', now: T0, config: POMODORO },
        { type: 'tick', now: T0 - 10 * MIN },
      ]),
    );
    expect(elapsedInPhase(s, T0 - 10 * MIN)).toBe(0);
    expect(s.clockAnomalies).toBe(1);
  });
});

describe('stop', () => {
  it('returns to idle from any active state', () => {
    for (const events of [
      [{ type: 'start', now: T0, config: POMODORO }],
      [
        { type: 'start', now: T0, config: POMODORO },
        { type: 'pause', now: T0 + MIN },
      ],
    ] satisfies TimerEvent[][]) {
      expect(reduceTimer(run(events), { type: 'stop', now: T0 + 2 * MIN })).toEqual({
        status: 'idle',
      });
    }
  });
});

describe('invariants under arbitrary event sequences', () => {
  const eventArb = constantFrom('pause', 'resume', 'tick', 'advance') as Arbitrary<
    'pause' | 'resume' | 'tick' | 'advance'
  >;

  it('elapsed stays within [0, duration], remaining is never negative, banked focus never decreases', () => {
    assert(
      property(
        array(tuple(eventArb, integer({ min: 0, max: 90 * MIN })), { maxLength: 60 }),
        (steps) => {
          let now = T0;
          let s: TimerState = reduceTimer(
            { status: 'idle' },
            { type: 'start', now, config: POMODORO },
          );
          let lastTotal = 0;
          for (const [type, dt] of steps) {
            now += dt;
            s = reduceTimer(s, { type, now });
            if (s.status === 'idle') throw new Error('went idle without stop');
            const el = elapsedInPhase(s, now);
            expect(el).toBeGreaterThanOrEqual(0);
            expect(el).toBeLessThanOrEqual(s.durationMs);
            expect(remainingInPhase(s, now)).toBeGreaterThanOrEqual(0);
            const total = totalFocusedMs(s, now);
            expect(total).toBeGreaterThanOrEqual(lastTotal);
            lastTotal = total;
            if (s.status === 'running') expect(s.segmentStartedAt).not.toBeNull();
            else expect(s.segmentStartedAt).toBeNull();
          }
        },
      ),
      { numRuns: 500 },
    );
  });

  it('total focused time can never exceed wall-clock time since start', () => {
    assert(
      property(
        array(tuple(eventArb, integer({ min: 0, max: 90 * MIN })), { maxLength: 60 }),
        (steps) => {
          let now = T0;
          let s: TimerState = reduceTimer(
            { status: 'idle' },
            { type: 'start', now, config: POMODORO },
          );
          for (const [type, dt] of steps) {
            now += dt;
            s = reduceTimer(s, { type, now });
            expect(totalFocusedMs(s, now)).toBeLessThanOrEqual(now - T0);
          }
        },
      ),
      { numRuns: 500 },
    );
  });
});
