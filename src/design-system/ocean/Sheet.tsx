import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { handFont, ocean } from './tokens';

/** Cream paper card used on top of the sea. */
export function Sheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.sheet, style]}>{children}</View>;
}

export function SheetTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Body({
  children,
  bold,
  style,
}: {
  children: ReactNode;
  bold?: boolean;
  style?: object;
}) {
  return <Text style={[styles.body, bold && styles.bold, style]}>{children}</Text>;
}

/** Small round pill: coin balance, level, etc. */
export function Pill({ children, dot }: { children: ReactNode; dot?: string }) {
  return (
    <View style={styles.pill}>
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      <Text style={styles.pillText}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: ocean.cream,
    borderRadius: 22,
    padding: 16,
    borderBottomWidth: 4,
    borderBottomColor: ocean.creamDeep,
    shadowColor: '#0F3250',
    shadowOpacity: 0.22,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 3 },
  },
  title: { fontFamily: handFont, fontSize: 28, color: ocean.ink, lineHeight: 32 },
  body: { fontSize: 15, lineHeight: 21, color: ocean.inkSoft, fontWeight: '600' },
  bold: { color: ocean.ink, fontWeight: '800' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: ocean.cream,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 3,
    borderBottomColor: ocean.creamDeep,
  },
  dot: { width: 16, height: 16, borderRadius: 8 },
  pillText: { fontSize: 16, fontWeight: '800', color: ocean.ink, fontVariant: ['tabular-nums'] },
});
