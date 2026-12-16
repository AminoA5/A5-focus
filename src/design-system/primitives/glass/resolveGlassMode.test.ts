import { resolveGlassMode, type GlassEnvironment } from './resolveGlassMode';

const base: GlassEnvironment = { os: 'ios', liquidGlassAvailable: true, reduceTransparency: false };

describe('resolveGlassMode', () => {
  it('uses native glass on iOS 26+', () => {
    expect(resolveGlassMode(base)).toBe('native');
  });

  it('falls back to blur on older iOS', () => {
    expect(resolveGlassMode({ ...base, liquidGlassAvailable: false })).toBe('blur');
  });

  it('uses the tinted fallback on Android', () => {
    expect(resolveGlassMode({ ...base, os: 'android', liquidGlassAvailable: false })).toBe('tint');
  });

  it('never claims native glass off iOS even if reported available', () => {
    expect(resolveGlassMode({ ...base, os: 'android' })).toBe('tint');
  });

  it.each(['ios', 'android', 'web'] as const)('Reduce Transparency forces opaque on %s', (os) => {
    expect(resolveGlassMode({ ...base, os, reduceTransparency: true })).toBe('opaque');
  });
});
