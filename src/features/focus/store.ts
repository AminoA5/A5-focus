import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { kvStorage } from '@/platform/storage';
import { toLocalIsoDate } from '@/features/exams/domain';
import { useExamsStore } from '@/features/exams/store';
import { useWorldStore } from '@/features/world/store';

import { IDLE, reduceTimer, type TimerEvent, type TimerState } from './domain';

type FocusState = {
  timer: TimerState;
  /** Exam the current session is for, if the user chose one. */
  subjectId: string | null;
  /** Last payout, shown once as a "you earned" card. */
  lastReward: { coins: number; xp: number } | null;
  setSubject: (id: string | null) => void;
  dispatch: (event: TimerEvent) => void;
  clearReward: () => void;
};

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      timer: IDLE,
      subjectId: null,
      lastReward: null,
      setSubject: (subjectId) => set({ subjectId }),
      clearReward: () => set({ lastReward: null }),
      dispatch: (event) => {
        const before = get().timer;
        // Always settle against the clock first, so a finished phase is paid out even if the
        // next thing the user does is press Stop (or the UI had not ticked yet).
        const settled =
          event.type === 'start' ? before : reduceTimer(before, { type: 'tick', now: event.now });
        let lastReward = get().lastReward;
        if (
          settled.status === 'phaseDone' &&
          settled.phase === 'focus' &&
          !(
            before.status === 'phaseDone' &&
            before.phase === 'focus' &&
            before.cycle === settled.cycle
          )
        ) {
          // Pay only the phase that just finished, once (keyed by session + cycle).
          const key = `${settled.startedAt}:${settled.cycle}`;
          const reward = useWorldStore.getState().grantFocus(key, settled.config.focusMs);
          if (reward) {
            lastReward = reward;
            const id = get().subjectId;
            if (id) {
              useExamsStore
                .getState()
                .addStudy(
                  id,
                  Math.floor(settled.config.focusMs / 60_000),
                  toLocalIsoDate(new Date(event.now)),
                );
            }
          }
        }
        const next = reduceTimer(settled, event);
        if (next === before && lastReward === get().lastReward) return;
        set({ timer: next, lastReward });
      },
    }),
    {
      name: 'afivefocus.focus.v1',
      storage: kvStorage,
      partialize: (s) => ({ timer: s.timer, subjectId: s.subjectId }),
    },
  ),
);
