import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../tokens/colors';
import { radius, spacing } from '../tokens/layout';
import { AppText } from './AppText';
import { GlassSurface } from './glass/GlassSurface';

export type FloatingTabItem = {
  key: string;
  label: string;
  focused: boolean;
  accessibilityLabel?: string;
  onPress: () => void;
  onLongPress?: () => void;
};

/**
 * Floating glass tab bar. Navigation-agnostic: the router layout adapts its state into
 * `items`. Text labels only for now; the custom icon set is a separate design deliverable.
 */
export function FloatingTabBar({ items }: { items: FloatingTabItem[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, spacing.xs) + spacing.xxs }]}
    >
      <GlassSurface borderRadius={radius.pill} style={styles.bar}>
        <View style={styles.row}>
          {items.map((item) => (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: item.focused }}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              onPress={item.onPress}
              onLongPress={item.onLongPress}
              style={[styles.item, item.focused && styles.itemFocused]}
            >
              <AppText
                variant="caption"
                color={item.focused ? 'textAccent' : 'textSecondary'}
                numberOfLines={1}
              >
                {item.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.lg, right: spacing.lg },
  bar: {},
  row: { flexDirection: 'row', padding: spacing.xxs },
  item: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemFocused: { backgroundColor: colors.surfaceTint },
});
