import { Redirect, type ErrorBoundaryProps } from 'expo-router';

import { SpikeError } from '@/design-system/dev/SpikeError';
import { RoomDiagnosticsScreen } from '@/features/home/spike/RoomDiagnosticsScreen';
import { crumb } from '@/shared/breadcrumbs';
import { SPIKES_ENABLED } from '@/shared/spikes';

export default function RoomDiagnosticsRoute() {
  if (!SPIKES_ENABLED) return <Redirect href="/" />;
  return <RoomDiagnosticsScreen />;
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <SpikeError error={error} retry={retry} onError={crumb} />;
}
