/**
 * Focus timer as a pure, timestamp-based state machine.
 *
 * Nothing here counts ticks: elapsed time is always derived from epoch-ms timestamps
 * (`now`) supplied by the caller, so the result is identical whether the UI ticked every
 * 250 ms or the app was suspended for an hour. The caller supplies `now`; the reducer never
 * reads a clock, which keeps it deterministic and testable.
 */
export type Phase = 'focus' | 'break';

export type TimerConfig = {
  focusMs: number;
  shortBreakMs: number;
  longBreakMs: number;
  /** A long break follows every Nth focus phase. */
  cyclesBeforeLongBreak: number;
};

export const POMODORO: TimerConfig = {
  focusMs: 25 * 60_000,
  shortBreakMs: 5 * 60_000,
  longBreakMs: 15 * 60_000,
  cyclesBeforeLongBreak: 4,
};
export const FIFTY_TEN: TimerConfig = {
  ...POMODORO,
  focusMs: 50 * 60_000,
  shortBreakMs: 10 * 60_000,
};
export const NINETY_FIFTEEN: TimerConfig = {
  ...POMODORO,
  focusMs: 90 * 60_000,
  shortBreakMs: 15 * 60_000,
};

export type ActiveTimer = {
  /** `phaseDone`: the phase's time is used up and the user has not advanced yet. */
  status: 'running' | 'paused' | 'phaseDone';
  phase: Phase;
  /** 1-based index of the current (or most recent) focus phase. */
  cycle: number;
  durationMs: number;
  /** Elapsed in this phase before the current running segment. */
  elapsedMs: number;
  /** Epoch ms when the current running segment began; null unless running. */
  segmentStartedAt: number | null;
  /** Epoch ms at which the phase reached its full duration; set when status is `phaseDone`. */
  phaseEndedAt: number | null;
  /** Focus time banked from fully completed focus phases (excludes the current phase). */
  focusedMs: number;
  /** Times a tick observed `now` earlier than the segment start (clock moved backwards). */
  clockAnomalies: number;
  startedAt: number;
  config: TimerConfig;
};

export type TimerState = { status: 'idle' } | ActiveTimer;

export type TimerEvent =
  | { type: 'start'; now: number; config: TimerConfig }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  /** Re-evaluate against the clock (call on foreground, on a UI timer, and when a notification fires). */
  | { type: 'tick'; now: number }
  /** Begin the next phase after `phaseDone`. */
  | { type: 'advance'; now: number }
  | { type: 'stop'; now: number };

export const IDLE: TimerState = { status: 'idle' };

/** Elapsed ms in the current phase at `now`, clamped to [0, durationMs]. */
export function elapsedInPhase(s: ActiveTimer, now: number): number {
  const segment = s.segmentStartedAt === null ? 0 : Math.max(0, now - s.segmentStartedAt);
  return Math.min(s.durationMs, Math.max(0, s.elapsedMs + segment));
}

export function remainingInPhase(s: ActiveTimer, now: number): number {
  return s.durationMs - elapsedInPhase(s, now);
}

/** Total focus time so far, including the live part of a focus phase in progress. */
export function totalFocusedMs(s: TimerState, now: number): number {
  if (s.status === 'idle') return 0;
  if (s.status === 'phaseDone') return s.focusedMs; // already banked
  return s.focusedMs + (s.phase === 'focus' ? elapsedInPhase(s, now) : 0);
}

function startPhase(
  prev: Pick<ActiveTimer, 'cycle' | 'focusedMs' | 'startedAt' | 'config' | 'clockAnomalies'>,
  phase: Phase,
  now: number,
): ActiveTimer {
  const { config } = prev;
  const durationMs =
    phase === 'focus'
      ? config.focusMs
      : prev.cycle % config.cyclesBeforeLongBreak === 0
        ? config.longBreakMs
        : config.shortBreakMs;
  return {
    status: 'running',
    phase,
    cycle: prev.cycle,
    durationMs,
    elapsedMs: 0,
    segmentStartedAt: now,
    phaseEndedAt: null,
    focusedMs: prev.focusedMs,
    clockAnomalies: prev.clockAnomalies,
    startedAt: prev.startedAt,
    config,
  };
}

/** If a running phase has used up its time, complete it at its exact scheduled end instant. */
function settle(s: ActiveTimer, now: number): ActiveTimer {
  if (s.status !== 'running' || s.segmentStartedAt === null) return s;
  const anomalies = now < s.segmentStartedAt ? s.clockAnomalies + 1 : s.clockAnomalies;
  const elapsed = elapsedInPhase(s, now);
  if (elapsed < s.durationMs) {
    return anomalies === s.clockAnomalies ? s : { ...s, clockAnomalies: anomalies };
  }
  return {
    ...s,
    status: 'phaseDone',
    elapsedMs: s.durationMs,
    phaseEndedAt: s.segmentStartedAt + (s.durationMs - s.elapsedMs),
    segmentStartedAt: null,
    focusedMs: s.phase === 'focus' ? s.focusedMs + s.durationMs : s.focusedMs,
    clockAnomalies: anomalies,
  };
}

export function reduceTimer(state: TimerState, event: TimerEvent): TimerState {
  if (event.type === 'start') {
    if (state.status !== 'idle') return state;
    return startPhase(
      { cycle: 1, focusedMs: 0, startedAt: event.now, config: event.config, clockAnomalies: 0 },
      'focus',
      event.now,
    );
  }
  if (state.status === 'idle') return state;
  if (event.type === 'stop') return IDLE;

  const s = settle(state, event.now);
  switch (event.type) {
    case 'tick':
      return s;
    case 'pause':
      if (s.status !== 'running') return s;
      return {
        ...s,
        status: 'paused',
        elapsedMs: elapsedInPhase(s, event.now),
        segmentStartedAt: null,
      };
    case 'resume':
      if (s.status !== 'paused') return s;
      return { ...s, status: 'running', segmentStartedAt: event.now };
    case 'advance':
      if (s.status !== 'phaseDone') return s;
      return s.phase === 'focus'
        ? startPhase(s, 'break', event.now)
        : startPhase({ ...s, cycle: s.cycle + 1 }, 'focus', event.now);
  }
}
