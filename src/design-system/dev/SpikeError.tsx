import { useEffect } from 'react';
import { View } from 'react-native';

import { AppText } from '../primitives/AppText';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { Screen } from '../primitives/Screen';
import { spacing } from '../tokens/layout';

/** DEV ONLY — shown by a route's ErrorBoundary so a JS render error is visible instead of closing the app. */
export function SpikeError({
  error,
  retry,
  onError,
}: {
  error: Error;
  retry: () => void;
  onError?: (message: string) => void;
}) {
  useEffect(() => {
    onError?.(
      `RENDER ERROR: ${error.message} ${(error.stack ?? '').split('\n').slice(0, 4).join(' | ')}`,
    );
  }, [error, onError]);
  return (
    <Screen>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="title2">This test screen hit an error</AppText>
        <Card>
          <AppText variant="footnote">{error.message}</AppText>
        </Card>
        <AppText variant="footnote" color="textSecondary">
          The error was also saved to the diagnostics log. Send me a screenshot of this screen.
        </AppText>
        <Button label="Try again" onPress={retry} />
      </View>
    </Screen>
  );
}
