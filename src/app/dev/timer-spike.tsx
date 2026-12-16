import { Redirect } from 'expo-router';

import { TimerSpikeScreen } from '@/features/focus/spike';

export default function TimerSpikeRoute() {
  if (!__DEV__ && !process.env.EXPO_PUBLIC_ENABLE_SPIKES) return <Redirect href="/" />;
  return <TimerSpikeScreen />;
}
