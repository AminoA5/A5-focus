import { View, type ViewProps } from 'react-native';

import { colors } from '../tokens/colors';
import { elevation, radius, spacing } from '../tokens/layout';

/** Opaque white content surface. Never glass. */
export function Card({ style, ...rest }: ViewProps) {
  return (
    <View
      {...rest}
      style={[
        elevation.e1,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing.md,
        },
        style,
      ]}
    />
  );
}
