import { DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { OfflineBanner } from '@/components/reva/offline-banner';

import { AuthProvider, useAuth } from '@/context/auth-context';
import { Reva } from '@/constants/reva-theme';

SplashScreen.preventAutoHideAsync();

const RevaTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: Reva.primary, background: Reva.background, card: Reva.card, text: Reva.text, border: Reva.border },
};

function RootNavigator() {
  const { user, initializing } = useAuth();

  useEffect(() => {
    if (!initializing) SplashScreen.hideAsync();
  }, [initializing]);

  if (initializing) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="laporan/[id]" options={{ headerShown: true, title: 'Detail Laporan', headerTintColor: Reva.primaryDark }} />
        <Stack.Screen name="match/[id]" options={{ headerShown: true, title: 'REVA MATCH', headerTintColor: Reva.primaryDark }} />
        <Stack.Screen name="laporan/edit/[id]" options={{ headerShown: true, title: 'Edit Laporan', headerTintColor: Reva.primaryDark }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={RevaTheme}>
      <AuthProvider>
        <StatusBar style="dark" />
        <View style={{ flex: 1 }}>
          <RootNavigator />
          <OfflineBanner />
        </View>
      </AuthProvider>
    </ThemeProvider>
  );
}
