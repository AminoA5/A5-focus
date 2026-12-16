import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="dev/gallery" options={{ presentation: 'modal' }} />
        <Stack.Screen name="dev/room-spike" options={{ presentation: 'modal' }} />
        <Stack.Screen name="dev/timer-spike" options={{ presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
