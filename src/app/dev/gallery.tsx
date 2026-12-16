import { LinearGradient } from 'expo-linear-gradient';
import { Redirect } from 'expo-router';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  GlassSurface,
  colors,
  contrastRatio,
  gradients,
  palette,
  radius,
  resolveGlassMode,
  spacing,
  typography,
  type GlassMode,
  type TypographyVariant,
} from '@/design-system';
import { Screen } from '@/design-system';

const MODES: GlassMode[] = ['native', 'blur', 'tint', 'opaque'];

/**
 * Dev-only design gallery. Used on real devices to compare glass fallbacks (Phase 0
 * spike b). Not reachable in production builds.
 */
export default function Gallery() {
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <Screen>
      <View style={{ gap: spacing.xl }}>
        <AppText variant="largeTitle">Design gallery</AppText>
        <AppText variant="footnote" color="textSecondary">
          {Platform.OS} {String(Platform.Version)} · dev only
        </AppText>

        <Section title="Glass modes over an illustrated backdrop">
          <AppText variant="footnote" color="textSecondary">
            Default on this device:{' '}
            {resolveGlassMode({
              os: Platform.OS,
              liquidGlassAvailable: isLiquidGlassAvailable(),
              reduceTransparency: false,
            })}
          </AppText>
          <View style={styles.backdrop}>
            <LinearGradient colors={gradients.azure} style={StyleSheet.absoluteFill} />
            <View style={[styles.blob, { backgroundColor: palette.coin, left: 16, top: 12 }]} />
            <View style={[styles.blob, { backgroundColor: palette.xp, right: 24, top: 40 }]} />
            <View
              style={[styles.blob, { backgroundColor: palette.success, left: 120, bottom: 8 }]}
            />
            <View style={styles.glassGrid}>
              {MODES.map((mode) => (
                <GlassSurface
                  key={mode}
                  forceMode={mode}
                  borderRadius={radius.xl}
                  style={styles.glassTile}
                >
                  <View style={styles.glassLabel}>
                    <AppText variant="caption">{mode}</AppText>
                  </View>
                </GlassSurface>
              ))}
            </View>
          </View>
          <AppText variant="footnote" color="textSecondary">
            &quot;native&quot; only renders real glass on iOS 26+; elsewhere it falls back to a
            plain view.
          </AppText>
        </Section>

        <Section title="Buttons">
          <Button label="Start focusing" />
          <Button label="Secondary action" variant="secondary" />
          <Button label="Disabled" disabled />
        </Section>

        <Section title="Type scale">
          {(Object.keys(typography) as TypographyVariant[]).map((variant) => (
            <AppText key={variant} variant={variant === 'timer' ? 'title1' : variant}>
              {variant === 'timer'
                ? '24:59 (timer 88pt, tabular)'
                : `${variant} — Every time you focus`}
            </AppText>
          ))}
        </Section>

        <Section title="Text contrast (WCAG)">
          {(
            [
              ['textPrimary', colors.textPrimary],
              ['textSecondary', colors.textSecondary],
              ['textAccent', colors.textAccent],
              ['textDisabled', colors.textDisabled],
            ] as const
          ).map(([name, hex]) => (
            <Card key={name}>
              <AppText color={name}>
                {name}: {contrastRatio(hex, colors.background).toFixed(2)}:1 on white
              </AppText>
            </Card>
          ))}
        </Section>
      </View>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="title2">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    height: 220,
    borderRadius: radius.xl,
    overflow: 'hidden',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  blob: { position: 'absolute', width: 72, height: 72, borderRadius: 36 },
  glassGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  glassTile: { width: '48%', height: 84 },
  glassLabel: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
