import type { ViewStyle } from 'react-native';

/** 4pt grid. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 56,
} as const;

export const screenPadding = spacing.lg;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  sheet: 36,
  pill: 999,
} as const;

/** Blue-tinted shadows. e1 resting, e2 raised, e3 floating. */
export const elevation = {
  e1: {
    shadowColor: '#1F4B99',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    shadowOpacity: 0.08,
    elevation: 1,
  },
  e2: {
    shadowColor: '#1F4B99',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 20,
    shadowOpacity: 0.12,
    elevation: 4,
  },
  e3: {
    shadowColor: '#1F4B99',
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 32,
    shadowOpacity: 0.16,
    elevation: 8,
  },
} as const satisfies Record<string, ViewStyle>;

/** Space reserved at the bottom of scrolling content for the floating tab bar. */
export const floatingTabBarClearance = 104;
