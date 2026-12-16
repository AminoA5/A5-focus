import { Redirect, type ErrorBoundaryProps } from 'expo-router';

import { RoomSpikeScreen } from '@/features/home/spike';
import { SpikeError } from '@/design-system/dev/SpikeError';
import { crumb } from '@/shared/breadcrumbs';
import { SPIKES_ENABLED } from '@/shared/spikes';

export default function RoomSpikeRoute() {
  if (!SPIKES_ENABLED) return <Redirect href="/" />;
  return <RoomSpikeScreen />;
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <SpikeError error={error} retry={retry} onError={crumb} />;
}
