import { colors, palette } from './colors';
import { contrastRatio } from './contrast';

const AA_BODY = 4.5;

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for identical colours', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#3F9BFF', '#3F9BFF')).toBeCloseTo(1, 5);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#1A6FDB', '#FFFFFF')).toBeCloseTo(
      contrastRatio('#FFFFFF', '#1A6FDB'),
      10,
    );
  });

  it('rejects malformed colours', () => {
    expect(() => contrastRatio('blue', '#FFFFFF')).toThrow();
  });
});

describe('palette text pairings meet WCAG AA', () => {
  const surfaces = [colors.background, colors.surfaceSoft, colors.surfaceTint] as const;

  it.each(surfaces)('primary text on %s', (bg) => {
    expect(contrastRatio(colors.textPrimary, bg)).toBeGreaterThanOrEqual(AA_BODY);
  });

  it.each(surfaces)('secondary text on %s', (bg) => {
    expect(contrastRatio(colors.textSecondary, bg)).toBeGreaterThanOrEqual(AA_BODY);
  });

  it.each(surfaces)('accent text on %s', (bg) => {
    expect(contrastRatio(colors.textAccent, bg)).toBeGreaterThanOrEqual(AA_BODY);
  });

  it('white text on the primary button colour', () => {
    expect(contrastRatio(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(AA_BODY);
  });
});

describe('palette values documented as NOT usable for text', () => {
  it('white on sky500 fails even large-text AA', () => {
    expect(contrastRatio(palette.white, palette.sky500)).toBeLessThan(AA_BODY);
  });

  it('ink400 on white fails body-text AA (decorative/disabled only)', () => {
    expect(contrastRatio(palette.ink400, palette.white)).toBeLessThan(AA_BODY);
  });
});
