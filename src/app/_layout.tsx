import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform, useWindowDimensions } from 'react-native';

import { registerBackgroundRefresh, useOpenArticleFromNotification } from '@/lib/notifications';
import { SavedProvider } from '@/lib/saved';
import { SettingsProvider, useTheme } from '@/lib/settings';

// Artykuł otwarty prosto z linku (albo z powiadomienia przy wyłączonej aplikacji) dostaje pod spodem zakładki,
// tak jak przy zwykłym otwarciu z listy. Dzięki temu ma strzałkę „wstecz”, która wraca do aplikacji.
export const unstable_settings = { anchor: '(tabs)' };

// Android potrafi po obrocie telefonu zmienić ikony na górnym pasku (godzina, bateria) na czarne, a na zielonym
// nagłówku ich nie widać. Dlatego kolor jest ustawiany ponownie po każdym obrocie i po powrocie do aplikacji.
function useLightStatusBar() {
  const { width, height } = useWindowDimensions();
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const apply = () => StatusBar.setStyle('light');
    apply();
    const afterRotation = setTimeout(apply, 600);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') apply();
    });
    return () => {
      clearTimeout(afterRotation);
      subscription.remove();
    };
  }, [width, height]);
}

function AppStack() {
  const { c } = useTheme();
  useLightStatusBar();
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
