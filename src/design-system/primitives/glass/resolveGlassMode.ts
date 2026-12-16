/**
 * Decides how a glass surface is rendered. Pure so it is unit-testable; the component
 * supplies the platform facts. See docs/architecture.md §6.4.
 *
 *  native  – iOS 26+ system glass (expo-glass-effect)
 *  blur    – iOS < 26: blur + white tint + highlight
 *  tint    – Android / other: near-opaque white + hairline (no live blur; see ADR 0003)
 *  opaque  – user enabled Reduce Transparency: plain white surface
 */
export type GlassMode = 'native' | 'blur' | 'tint' | 'opaque';

export type GlassEnvironment = {
  os: 'ios' | 'android' | 'web' | 'windows' | 'macos';
  liquidGlassAvailable: boolean;
  reduceTransparency: boolean;
};

export function resolveGlassMode(env: GlassEnvironment): GlassMode {
  if (env.reduceTransparency) return 'opaque';
  if (env.os === 'ios') return env.liquidGlassAvailable ? 'native' : 'blur';
  return 'tint';
}
