import type { ReactNode } from 'react';
import { View } from 'react-native';

import { spacing } from '../tokens/layout';
import { AppText } from './AppText';
import { Card } from './Card';
import { Screen } from './Screen';

export type PhasePlaceholderProps = {
  title: string;
  phase: string;
  summary: string;
  /** Optional extra content below the card (for example dev-only entry points). */
  children?: ReactNode;
};

/**
 * Honest stand-in for a feature that has not been built yet. It states the phase in
 * which the feature is planned and does not imitate working behaviour.
 */
export function PhasePlaceholder({ title, phase, summary, children }: PhasePlaceholderProps) {
  return (
    <Screen tabBarClearance>
      <View style={{ gap: spacing.md }}>
        <AppText variant="largeTitle">{title}</AppText>
        <Card>
          <AppText variant="headline">Not built yet</AppText>
          <AppText variant="callout" color="textSecondary" style={{ marginTop: spacing.xxs }}>
            {summary}
          </AppText>
          <AppText variant="footnote" color="textAccent" style={{ marginTop: spacing.sm }}>
            Planned: {phase}
          </AppText>
        </Card>
        {children}
      </View>
    </Screen>
  );
}
