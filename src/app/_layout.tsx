import '@/global.css';

import { NAV_THEME } from '@/lib/theme';
import { initRobotTransport } from '@/store/robot';
import { ThemeProvider } from 'expo-router/react-navigation';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import * as React from 'react';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export default function RootLayout() {
  const { setColorScheme } = useColorScheme();

  // Uygulama yalnızca koyu temayı kullanır.
  React.useEffect(() => {
    setColorScheme('dark');
    initRobotTransport();
  }, [setColorScheme]);

  return (
    <ThemeProvider value={NAV_THEME.dark}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
      <PortalHost />
    </ThemeProvider>
  );
}
