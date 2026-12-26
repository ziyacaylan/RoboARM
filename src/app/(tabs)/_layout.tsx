import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { GamepadIcon, ImageIcon, SettingsIcon, TerminalIcon } from 'lucide-react-native';
import { Icon } from '@/components/ui/icon';
import { THEME } from '@/lib/theme';

const TAB = (icon: typeof GamepadIcon) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon as={icon} size={24} color={color as string} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: THEME.dark.primary,
        tabBarInactiveTintColor: THEME.dark.mutedForeground,
        tabBarStyle: { backgroundColor: THEME.dark.card, borderTopColor: THEME.dark.border },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Kontrol', tabBarIcon: TAB(GamepadIcon) }} />
      <Tabs.Screen name="poses" options={{ title: 'Pozlar', tabBarIcon: TAB(ImageIcon) }} />
      <Tabs.Screen name="terminal" options={{ title: 'Terminal', tabBarIcon: TAB(TerminalIcon) }} />
      <Tabs.Screen name="settings" options={{ title: 'Ayarlar', tabBarIcon: TAB(SettingsIcon) }} />
    </Tabs>
  );
}
