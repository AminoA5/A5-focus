import { useExamsStore } from '@/features/exams/store';
import { useWorldStore } from '@/features/world/store';

import { POMODORO } from './domain';
import { useFocusStore } from './store';

jest.mock('@/platform/storage', () => {
  const { createJSONStorage } = jest.requireActual('zustand/middleware');
  const memory = new Map<string, string>();
  return {
    kvStorage: createJSONStorage(() => ({
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => void memory.set(k, v),
      removeItem: (k: string) => void memory.delete(k),
    })),
  };
});

const MIN = 60_000;
const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime();

function reset() {
  useFocusStore.setState({ timer: { status: 'idle' }, subjectId: null, lastReward: null });
  useWorldStore.setState({
    coins: 0,
    xp: 0,
    shipStage: 0,
    totalFocusMs: 0,
    claimedKeys: [],
    unlockedRooms: ['study', 'bedroom'],
  });
  useExamsStore.setState({ exams: [] });
}

describe('focus rewards', () => {
  beforeEach(reset);

  it('pays a completed 25-minute session exactly once', () => {
    const { dispatch } = useFocusStore.getState();
    dispatch({ type: 'start', now: T0, config: POMODORO });
    dispatch({ type: 'tick', now: T0 + 24 * MIN });
    expect(useWorldStore.getState().coins).toBe(0);
    dispatch({ type: 'tick', now: T0 + 25 * MIN });
    dispatch({ type: 'tick', now: T0 + 26 * MIN });
    expect(useWorldStore.getState().coins).toBe(25);
    expect(useWorldStore.getState().xp).toBe(50);
    expect(useFocusStore.getState().lastReward).toEqual({ coins: 25, xp: 50 });
  });

  it('pays nothing when stopped early', () => {
    const { dispatch } = useFocusStore.getState();
    dispatch({ type: 'start', now: T0, config: POMODORO });
    dispatch({ type: 'stop', now: T0 + 10 * MIN });
    expect(useWorldStore.getState().coins).toBe(0);
    expect(useFocusStore.getState().timer.status).toBe('idle');
  });

  it('still pays when Stop is pressed after the time was already up', () => {
    const { dispatch } = useFocusStore.getState();
    dispatch({ type: 'start', now: T0, config: POMODORO });
    dispatch({ type: 'stop', now: T0 + 40 * MIN });
    expect(useWorldStore.getState().coins).toBe(25);
  });

  it('does not pay for breaks, and pays the next focus phase', () => {
    const { dispatch } = useFocusStore.getState();
    dispatch({ type: 'start', now: T0, config: POMODORO });
    dispatch({ type: 'tick', now: T0 + 25 * MIN });
    dispatch({ type: 'advance', now: T0 + 25 * MIN });
    dispatch({ type: 'tick', now: T0 + 30 * MIN });
    expect(useWorldStore.getState().coins).toBe(25);
    dispatch({ type: 'advance', now: T0 + 30 * MIN });
    dispatch({ type: 'tick', now: T0 + 55 * MIN });
    expect(useWorldStore.getState().coins).toBe(50);
  });

  it('credits study minutes to the chosen exam', () => {
    useExamsStore
      .getState()
      .addExam({ subject: 'Biology', date: '2026-12-20', difficulty: 2, targetHours: 10 });
    const exam = useExamsStore.getState().exams[0]!;
    useFocusStore.getState().setSubject(exam.id);
    const { dispatch } = useFocusStore.getState();
    dispatch({ type: 'start', now: T0, config: POMODORO });
    dispatch({ type: 'tick', now: T0 + 25 * MIN });
    const updated = useExamsStore.getState().exams[0]!;
    expect(updated.studiedMinutes).toBe(25);
    expect(updated.lastStudiedDate).toBe('2026-12-16');
  });
});

describe('exam store validation', () => {
  beforeEach(reset);
  it('rejects bad input', () => {
    const add = useExamsStore.getState().addExam;
    expect(add({ subject: ' ', date: '2026-12-20', difficulty: 1, targetHours: 5 })).toMatch(
      /subject/i,
    );
    expect(add({ subject: 'X', date: '2026-13-40', difficulty: 1, targetHours: 5 })).toMatch(
      /date/i,
    );
    expect(add({ subject: 'X', date: '2026-12-20', difficulty: 1, targetHours: 0 })).toMatch(
      /hours/i,
    );
    expect(useExamsStore.getState().exams).toHaveLength(0);
  });
});
