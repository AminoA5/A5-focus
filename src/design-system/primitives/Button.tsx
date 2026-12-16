import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { colors } from '../tokens/colors';
import { radius, spacing } from '../tokens/layout';
import { springs } from '../tokens/motion';
import { AppText } from './AppText';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: 'primary' | 'secondary';
};

export function Button({
  label,
  variant = 'primary',
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: ButtonProps) {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const primary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      {...rest}
      onPressIn={(event) => {
        if (!reduceMotion) scale.set(withSpring(0.97, springs.snappy));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reduceMotion) scale.set(withSpring(1, springs.snappy));
        onPressOut?.(event);
      }}
    >
      <Animated.View
        style={[
          styles.base,
          {
            backgroundColor: primary ? colors.primary : colors.surfaceTint,
            opacity: disabled ? 0.5 : 1,
          },
          animatedStyle,
        ]}
      >
        <AppText variant="headline" color={primary ? 'onPrimary' : 'textAccent'}>
          {label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
