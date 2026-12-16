import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gradients } from '../tokens/colors';
import { floatingTabBarClearance, screenPadding } from '../tokens/layout';

export type ScreenProps = {
  children: ReactNode;
  /** Scrollable content (default) or a fixed full-bleed layout. */
  scroll?: boolean;
  /** Reserve space for the floating tab bar. True for screens inside the tabs. */
  tabBarClearance?: boolean;
};

/** White-dominant screen with a faint sky wash at the top. */
export function Screen({ children, scroll = true, tabBarClearance = false }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + screenPadding,
    paddingHorizontal: screenPadding,
    paddingBottom: (tabBarClearance ? floatingTabBarClearance : insets.bottom) + screenPadding,
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.skyWash} style={styles.wash} pointerEvents="none" />
      {scroll ? (
        <ScrollView contentContainerStyle={padding} contentInsetAdjustmentBehavior="never">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fixed, padding]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  wash: { ...StyleSheet.absoluteFill, height: 320 },
  fixed: { flex: 1 },
});
