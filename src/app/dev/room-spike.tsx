import { Redirect } from 'expo-router';

import { RoomSpikeScreen } from '@/features/home/spike';

export default function RoomSpikeRoute() {
  if (!__DEV__ && !process.env.EXPO_PUBLIC_ENABLE_SPIKES) return <Redirect href="/" />;
  return <RoomSpikeScreen />;
}
