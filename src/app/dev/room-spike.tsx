import { Redirect } from 'expo-router';

import { RoomSpikeScreen } from '@/features/home/spike';
import { SPIKES_ENABLED } from '@/shared/spikes';

export default function RoomSpikeRoute() {
  if (!SPIKES_ENABLED) return <Redirect href="/" />;
  return <RoomSpikeScreen />;
}
