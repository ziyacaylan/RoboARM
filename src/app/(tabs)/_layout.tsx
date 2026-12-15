import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';

import { colors } from '@/lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} color={color as string} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.cardBorder },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Kontrol', tabBarIcon: icon('game-controller') }} />
      <Tabs.Screen name="poses" options={{ title: 'Pozlar', tabBarIcon: icon('albums') }} />
      <Tabs.Screen name="terminal" options={{ title: 'Terminal', tabBarIcon: icon('terminal') }} />
      <Tabs.Screen name="settings" options={{ title: 'Ayarlar', tabBarIcon: icon('settings') }} />
    </Tabs>
  );
}
