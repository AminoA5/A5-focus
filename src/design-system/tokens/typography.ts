import type { TextStyle } from 'react-native';

/**
 * Type scale (pt). The system font is used until the Phase 0 on-device font specimen
 * (Figtree / Plus Jakarta Sans / Nunito) picks a bundled family; see docs/adr/0004.
 * The timer requires tabular numerals so digits do not jitter as they change.
 */
export const typography = {
  timer: { fontSize: 88, lineHeight: 96, fontWeight: '600', fontVariant: ['tabular-nums'] },
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
