import { CaveatBrush_400Regular, useFonts } from '@expo-google-fonts/caveat-brush';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { installCrashLog } from '@/shared/breadcrumbs';
import { SPIKES_ENABLED } from '@/shared/spikes';

if (SPIKES_ENABLED) installCrashLog();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ CaveatBrush_400Regular });
  if (!fontsLoaded && !fontError) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="house" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="ship" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="dev/gallery" options={{ presentation: 'modal' }} />
        <Stack.Screen name="dev/room-spike" options={{ presentation: 'modal' }} />
        <Stack.Screen name="dev/timer-spike" options={{ presentation: 'modal' }} />
        <Stack.Screen name="dev/room-diagnostics" options={{ presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
