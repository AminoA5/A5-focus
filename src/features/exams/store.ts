import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { kvStorage } from '@/platform/storage';
import { newId } from '@/shared/id';

import { isValidDate, type Difficulty, type Exam } from './domain';

export type NewExam = {
  subject: string;
  date: string;
  difficulty: Difficulty;
  targetHours: number;
};

type ExamsState = {
  exams: Exam[];
  /** Returns an error message, or null on success. */
  addExam: (input: NewExam) => string | null;
  removeExam: (id: string) => void;
  addStudy: (id: string, minutes: number, today: string) => void;
};

export const useExamsStore = create<ExamsState>()(
  persist(
    (set, get) => ({
      exams: [],
      addExam: ({ subject, date, difficulty, targetHours }) => {
        const name = subject.trim();
        if (!name) return 'Write the subject name.';
        if (!isValidDate(date)) return 'Write the date like 2026-12-30.';
        if (!(targetHours > 0)) return 'Study hours must be more than 0.';
        set({
          exams: [
            ...get().exams,
            {
              id: newId(),
              subject: name,
              date,
              difficulty,
              targetMinutes: Math.round(targetHours * 60),
              studiedMinutes: 0,
              lastStudiedDate: null,
            },
          ],
        });
        return null;
      },
      removeExam: (id) => set({ exams: get().exams.filter((e) => e.id !== id) }),
      addStudy: (id, minutes, today) =>
        set({
          exams: get().exams.map((e) =>
            e.id === id
              ? {
                  ...e,
                  studiedMinutes: e.studiedMinutes + Math.max(0, minutes),
                  lastStudiedDate: today,
                }
              : e,
          ),
        }),
    }),
    { name: 'afivefocus.exams.v1', storage: kvStorage },
  ),
);
