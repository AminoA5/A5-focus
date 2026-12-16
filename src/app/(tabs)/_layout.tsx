import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';

import { FloatingTabBar } from '@/design-system';

/** Adapts router tab state to the navigation-agnostic FloatingTabBar (mirrors the stock bar's press handling). */
function renderTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const items = state.routes.map((route, index) => {
    const options = descriptors[route.key]?.options;
    const focused = state.index === index;
    const label = typeof options?.title === 'string' ? options.title : route.name;
    return {
      key: route.key,
      label,
      focused,
      accessibilityLabel:
        options?.tabBarAccessibilityLabel ?? `${label}, tab ${index + 1} of ${state.routes.length}`,
      onPress: () => {
        const event = emitter.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        if (!focused && !event.defaultPrevented) navigateToTab(route.key);
      },
      onLongPress: () => {
        emitter.emit({ type: 'tabLongPress', target: route.key });
      },
    };
  });
  return <FloatingTabBar items={items} />;
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="focus" options={{ title: 'Focus' }} />
      <Tabs.Screen name="plan" options={{ title: 'Plan' }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats' }} />
      <Tabs.Screen name="me" options={{ title: 'Me' }} />
    </Tabs>
  );
}
