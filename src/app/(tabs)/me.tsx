import { router } from 'expo-router';

import { Button, PhasePlaceholder } from '@/design-system';
import { SPIKES_ENABLED } from '@/shared/spikes';

export default function MeTab() {
  return (
    <PhasePlaceholder
      title="Me"
      phase="Phases 1 and 4"
      summary="Preferences now; account, backup and sync once Supabase sync lands."
    >
      {SPIKES_ENABLED ? (
        <Button
          variant="secondary"
          label="Test tools (Phase 0 spikes)"
          onPress={() => router.push('/dev/gallery')}
        />
      ) : null}
    </PhasePlaceholder>
  );
}
