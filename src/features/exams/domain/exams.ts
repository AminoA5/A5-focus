/**
 * Exam planning: which subject to study today and how strict the app should be.
 * This is a transparent rules-based score (days left, difficulty, remaining study, how long
 * since last studied). It is not a language model.
 *
 * Exam dates are calendar dates (`YYYY-MM-DD`, the user's local day), not instants.
 */
export type Difficulty = 1 | 2 | 3;

export type Exam = {
  id: string;
  subject: string;
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string;
  difficulty: Difficulty;
  /** Total focus minutes the user wants to put into this exam. */
  targetMinutes: number;
  studiedMinutes: number;
  /** Local calendar date of the last study session, `YYYY-MM-DD`, if any. */
  lastStudiedDate: string | null;
};

const DAY_MS = 86_400_000;

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / DAY_MS);
}

export function isValidDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y!, m! - 1, d!));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m! - 1 && t.getUTCDate() === d;
}

/** Local `YYYY-MM-DD` for a Date. */
export function toLocalIsoDate(now: Date): string {
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${mm}-${dd}`;
}

/** Whole calendar days from `today` to the exam (0 = today, negative = already past). */
export function daysLeft(exam: Pick<Exam, 'date'>, today: string): number {
  return dayNumber(exam.date) - dayNumber(today);
}

/** How strict the app is, by days left. Mirrors the "How Pip gets stricter" ladder. */
export type EscalationStage = 'far' | 'gentle' | 'plan' | 'lock' | 'final' | 'examDay';

export function escalationStage(days: number): EscalationStage {
  if (days <= 0) return 'examDay';
  if (days <= 1) return 'final';
  if (days <= 3) return 'lock';
  if (days <= 7) return 'plan';
  if (days <= 14) return 'gentle';
  return 'far';
}

export const ESCALATION_LADDER: readonly {
  stage: EscalationStage;
  maxDays: number;
  title: string;
  description: string;
}[] = [
  {
    stage: 'gentle',
    maxDays: 14,
    title: 'Gentle notes',
    description: 'Pip leaves friendly reminders.',
  },
  {
    stage: 'plan',
    maxDays: 7,
    title: 'Study plan',
    description: 'Pip builds a daily plan for you.',
  },
  {
    stage: 'lock',
    maxDays: 3,
    title: 'Apps get locked',
    description: 'Distracting apps stay shut until you start a session.',
  },
  {
    stage: 'final',
    maxDays: 1,
    title: 'Longer sessions',
    description: 'Pip asks for longer, focused sessions.',
  },
  {
    stage: 'examDay',
    maxDays: 0,
    title: 'Exam day',
    description: 'Good luck. Pip believes in you.',
  },
];

export type PickReason = 'soonest' | 'hard' | 'behind' | 'not-studied-lately';

export type TodayPick = { exam: Exam; score: number; reasons: PickReason[]; daysLeft: number };

const DIFFICULTY_WEIGHT: Record<Difficulty, number> = { 1: 1, 2: 1.4, 3: 1.9 };

/**
 * Rank upcoming exams for today. Score = difficulty x (minutes still to study / days left),
 * plus a bonus for subjects not studied in the last days. Past exams are ignored.
 */
export function rankExams(exams: readonly Exam[], today: string): TodayPick[] {
  const upcoming = exams
    .map((exam) => ({ exam, days: daysLeft(exam, today) }))
    .filter((x) => x.days >= 0);
  if (upcoming.length === 0) return [];
  const minDays = Math.min(...upcoming.map((x) => x.days));

  return upcoming
    .map(({ exam, days }) => {
      const remaining = Math.max(0, exam.targetMinutes - exam.studiedMinutes);
      const pace = remaining / Math.max(1, days); // minutes/day still needed
      const since =
        exam.lastStudiedDate === null
          ? 7
          : Math.max(0, daysLeftBetween(exam.lastStudiedDate, today));
      const staleBonus = Math.min(since, 7) * 4;
      const score = DIFFICULTY_WEIGHT[exam.difficulty] * pace + staleBonus;
      const reasons: PickReason[] = [];
      if (days === minDays) reasons.push('soonest');
      if (exam.difficulty === 3) reasons.push('hard');
      if (remaining > 0 && exam.studiedMinutes / Math.max(1, exam.targetMinutes) < 0.5)
        reasons.push('behind');
      if (since >= 3) reasons.push('not-studied-lately');
      return { exam, score, reasons, daysLeft: days };
    })
    .sort(
      (a, b) => b.score - a.score || a.daysLeft - b.daysLeft || a.exam.id.localeCompare(b.exam.id),
    );
}

function daysLeftBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

export function pickToday(exams: readonly Exam[], today: string): TodayPick | null {
  return rankExams(exams, today)[0] ?? null;
}

/** The strictest stage across all upcoming exams (used for the app-wide mood). */
export function strictestStage(exams: readonly Exam[], today: string): EscalationStage {
  const order: EscalationStage[] = ['far', 'gentle', 'plan', 'lock', 'final', 'examDay'];
  let worst = 0;
  for (const e of exams) {
    const d = daysLeft(e, today);
    if (d < 0) continue;
    worst = Math.max(worst, order.indexOf(escalationStage(d)));
  }
  return order[worst]!;
}

export function studiedFraction(exam: Exam): number {
  return Math.min(1, exam.studiedMinutes / Math.max(1, exam.targetMinutes));
}
