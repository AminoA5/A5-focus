import {
  daysLeft,
  escalationStage,
  isValidDate,
  pickToday,
  rankExams,
  strictestStage,
  toLocalIsoDate,
  type Exam,
} from './exams';

const base = {
  targetMinutes: 600,
  studiedMinutes: 0,
  lastStudiedDate: null,
  difficulty: 2,
} as const;
const exam = (id: string, date: string, extra: Partial<Exam> = {}): Exam => ({
  id,
  subject: id,
  date,
  ...base,
  ...extra,
});

describe('dates', () => {
  it('counts calendar days across month and DST boundaries', () => {
    expect(daysLeft({ date: '2026-12-20' }, '2026-12-16')).toBe(4);
    expect(daysLeft({ date: '2026-03-30' }, '2026-03-28')).toBe(2);
    expect(daysLeft({ date: '2026-12-16' }, '2026-12-16')).toBe(0);
    expect(daysLeft({ date: '2026-12-15' }, '2026-12-16')).toBe(-1);
  });
  it('validates ISO dates', () => {
    expect(isValidDate('2026-02-28')).toBe(true);
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('26-1-1')).toBe(false);
  });
  it('formats the local day', () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('escalation ladder', () => {
  it.each([
    [30, 'far'],
    [14, 'gentle'],
    [8, 'gentle'],
    [7, 'plan'],
    [4, 'plan'],
    [3, 'lock'],
    [2, 'lock'],
    [1, 'final'],
    [0, 'examDay'],
  ])('%i days left -> %s', (days, stage) => {
    expect(escalationStage(days)).toBe(stage);
  });

  it('takes the strictest stage among upcoming exams only', () => {
    const exams = [exam('a', '2026-12-30'), exam('b', '2026-12-18'), exam('old', '2026-12-01')];
    expect(strictestStage(exams, '2026-12-16')).toBe('lock');
    expect(strictestStage([], '2026-12-16')).toBe('far');
  });
});

describe('pickToday', () => {
  const today = '2026-12-16';
  it('returns null with no upcoming exams', () => {
    expect(pickToday([], today)).toBeNull();
    expect(pickToday([exam('old', '2026-12-01')], today)).toBeNull();
  });

  it('prefers the nearer exam when everything else is equal', () => {
    const pick = pickToday([exam('Far', '2026-12-30'), exam('Near', '2026-12-20')], today);
    expect(pick?.exam.id).toBe('Near');
    expect(pick?.reasons).toContain('soonest');
  });

  it('weighs difficulty', () => {
    const pick = pickToday(
      [
        exam('Easy', '2026-12-24', { difficulty: 1 }),
        exam('Hard', '2026-12-24', { difficulty: 3 }),
      ],
      today,
    );
    expect(pick?.exam.id).toBe('Hard');
    expect(pick?.reasons).toContain('hard');
  });

  it('moves on to a neglected subject once the near one is on track', () => {
    const exams = [
      exam('Near', '2026-12-19', { studiedMinutes: 590, lastStudiedDate: '2026-12-16' }),
      exam('Neglected', '2026-12-26', { studiedMinutes: 0, lastStudiedDate: '2026-12-08' }),
    ];
    const ranked = rankExams(exams, today);
    expect(ranked[0]?.exam.id).toBe('Neglected');
    expect(ranked[0]?.reasons).toContain('not-studied-lately');
    expect(ranked[0]?.reasons).toContain('behind');
  });

  it('is deterministic on ties', () => {
    const a = rankExams([exam('b', '2026-12-20'), exam('a', '2026-12-20')], today).map(
      (p) => p.exam.id,
    );
    expect(a).toEqual(['a', 'b']);
  });
});
