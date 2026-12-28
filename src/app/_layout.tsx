import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { registerBackgroundRefresh, useOpenArticleFromNotification } from '@/lib/notifications';
import { SavedProvider } from '@/lib/saved';
import { SettingsProvider, useTheme } from '@/lib/settings';

// Artykuł otwarty prosto z linku (albo z powiadomienia przy wyłączonej aplikacji) dostaje pod spodem zakładki,
// tak jak przy zwykłym otwarciu z listy. Dzięki temu ma strzałkę „wstecz”, która wraca do aplikacji.
export const unstable_settings = { anchor: '(tabs)' };

function AppStack() {
  const { c } = useTheme();
  useOpenArticleFromNotification();

  useEffect(() => {
    registerBackgroundRefresh();
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.header },
          headerTintColor: '#fff',
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '700' },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: c.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="artykul/[id]" options={{ title: '' }} />
        <Stack.Screen name="dzial/[id]" options={{ title: '' }} />
        <Stack.Screen name="wideo/[id]" options={{ title: 'Wideo' }} />
        <Stack.Screen name="szukaj" options={{ title: 'Szukaj' }} />
        <Stack.Screen name="ramowka" options={{ title: 'Program TV' }} />
        <Stack.Screen name="wyslij" options={{ title: 'Wyślij info do redakcji' }} />
        <Stack.Screen name="ustawienia" options={{ title: 'Ustawienia' }} />
        <Stack.Screen name="miejscowosci" options={{ title: 'Moje miejscowości' }} />
        <Stack.Screen name="prywatnosc" options={{ title: 'Prywatność' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SettingsProvider>
      <SavedProvider>
        <AppStack />
      </SavedProvider>
    </SettingsProvider>
  );
}
