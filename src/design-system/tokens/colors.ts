/**
 * Colour tokens. White dominates; blue is the brand; warm accents belong to the
 * illustrated world, not the UI chrome. Pairings relied on for text are verified by
 * colors.test.ts (WCAG AA = 4.5:1 for body text).
 */
export const palette = {
  white: '#FFFFFF',
  ice50: '#F5FAFF',
  ice100: '#EAF4FF',
  ice200: '#D6EAFF',
  sky300: '#9CCBFF',
  sky400: '#6DB3FF',
  sky500: '#3F9BFF', // fills only: white text on this fails AA
  blue600: '#1A6FDB',
  blue700: '#1763C7',
  ink900: '#0B1B33',
  ink600: '#4A5B75',
  ink400: '#8393AD', // decorative / disabled only: fails AA on white
  line: '#E6EEF9',
  success: '#2EBD85',
  warning: '#FFB020',
  danger: '#F0506E',
  coin: '#FFC94D',
  xp: '#6C7CFF',
} as const;

/** Illustration-only accents (furniture, plants, companion). Not for UI chrome. */
export const illustrationAccents = {
  wood: '#E8D5B7',
  butter: '#FFE9A8',
  blush: '#FFD6DE',
  mint: '#CFF3E3',
} as const;

/** Semantic tokens: screens use these, never raw palette values. */
export const colors = {
  background: palette.white,
  surface: palette.white,
  surfaceSoft: palette.ice50,
  surfaceTint: palette.ice100,
  border: palette.line,
  textPrimary: palette.ink900,
  textSecondary: palette.ink600,
  textDisabled: palette.ink400,
  textAccent: palette.blue700,
  primary: palette.blue600,
  primaryPressed: palette.blue700,
  onPrimary: palette.white,
  shadow: '#1F4B99',
} as const;

export const gradients = {
  sky: ['#FFFFFF', '#EAF4FF', '#CFE6FF'],
  azure: ['#6DB3FF', '#3F7BFF'],
  /** Soft header wash that fades to white; used behind the top of a screen. */
  skyWash: ['#DCEBFF', '#FFFFFF'],
} as const;

export type ColorToken = keyof typeof colors;
