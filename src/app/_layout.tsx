import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '@/lib/theme';
import { RobotProvider } from '@/state/RobotContext';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.card, primary: colors.accent, border: colors.cardBorder },
};

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <RobotProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false }} />
        </RobotProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
