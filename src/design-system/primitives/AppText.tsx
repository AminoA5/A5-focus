import { Text, type TextProps } from 'react-native';

import { colors, type ColorToken } from '../tokens/colors';
import { typography, type TypographyVariant } from '../tokens/typography';

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ColorToken;
};

export function AppText({ variant = 'body', color = 'textPrimary', style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[typography[variant], { color: colors[color] }, style]} />;
}
