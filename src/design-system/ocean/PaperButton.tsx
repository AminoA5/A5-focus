import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { handFont, ocean } from './tokens';

export type PaperButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  tone?: 'orange' | 'cream';
  small?: boolean;
};

/** Chunky paper-cut button with a hand-lettered label. */
export function PaperButton({
  label,
  tone = 'orange',
  small,
  disabled,
  ...rest
}: PaperButtonProps) {
  const orange = tone === 'orange';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      {...rest}
      style={({ pressed }) => [
        styles.base,
        small ? styles.small : styles.large,
        {
          backgroundColor: orange ? ocean.orange : ocean.cream,
          borderBottomColor: orange ? ocean.orangeDeep : ocean.creamDeep,
        },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[styles.label, small && styles.labelSmall, { color: orange ? '#fff' : ocean.ink }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 18,
    borderBottomWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-0.8deg' }],
  },
  large: { minHeight: 58, paddingHorizontal: 28 },
  small: { minHeight: 44, paddingHorizontal: 18 },
  label: { fontFamily: handFont, fontSize: 28, letterSpacing: 0.3 },
  labelSmall: { fontSize: 21 },
  pressed: { transform: [{ rotate: '-0.8deg' }, { translateY: 2 }], borderBottomWidth: 3 },
  disabled: { opacity: 0.5 },
});
