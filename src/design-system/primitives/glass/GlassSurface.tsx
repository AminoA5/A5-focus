import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors } from '../../tokens/colors';
import { elevation, radius as radii } from '../../tokens/layout';
import { resolveGlassMode, type GlassMode } from './resolveGlassMode';
import { useReduceTransparency } from './useReduceTransparency';

export type GlassSurfaceProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Corner radius. Defaults to a pill-friendly large radius. */
  borderRadius?: number;
  /** Optional tint for the native iOS 26 glass. */
  tintColor?: ColorValue;
  /** Forces a mode (used by the dev gallery to compare fallbacks). */
  forceMode?: GlassMode;
};

/**
 * Floating-chrome surface. Use ONLY for floating controls (tab bar, toolbars, chips) –
 * content surfaces stay opaque white. Max ~3 per screen. See docs/architecture.md §6.4.
 */
export function GlassSurface({
  children,
  style,
  borderRadius = radii.xxl,
  tintColor,
  forceMode,
}: GlassSurfaceProps) {
  const reduceTransparency = useReduceTransparency();
  const mode =
    forceMode ??
    resolveGlassMode({
      os: Platform.OS,
      liquidGlassAvailable: Platform.OS === 'ios' && isLiquidGlassAvailable(),
      reduceTransparency,
    });

  if (mode === 'native') {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={tintColor}
        colorScheme="light"
        style={[{ borderRadius }, style]}
      >
        {children}
      </GlassView>
    );
  }

  // Shadow lives on the outer view; the inner view clips the blur to the radius.
  return (
    <View style={[elevation.e2, { borderRadius }, style]}>
      <View
        style={[styles.clip, { borderRadius }, mode === 'opaque' ? styles.opaque : styles.border]}
      >
        {mode === 'blur' ? (
          <>
            <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
            <View style={[StyleSheet.absoluteFill, styles.blurOverlay]} />
          </>
        ) : (
          <View style={[StyleSheet.absoluteFill, mode === 'tint' ? styles.tint : styles.opaque]} />
        )}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', flexGrow: 1 },
  border: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.7)' },
  opaque: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tint: { backgroundColor: 'rgba(255,255,255,0.88)' },
  blurOverlay: { backgroundColor: 'rgba(255,255,255,0.55)' },
});
