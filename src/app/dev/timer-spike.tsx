import { Redirect } from 'expo-router';

import { TimerSpikeScreen } from '@/features/focus/spike';
import { SPIKES_ENABLED } from '@/shared/spikes';

export default function TimerSpikeRoute() {
  if (!SPIKES_ENABLED) return <Redirect href="/" />;
  return <TimerSpikeScreen />;
}
