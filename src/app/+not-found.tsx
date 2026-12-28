import { router, Stack } from 'expo-router';

import { EmptyView } from '@/components/StateViews';

// Nieistniejący adres (np. stary link do usuniętego ekranu). Bez tego pliku Expo pokazuje ekran po angielsku.
export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Nie ma takiej strony' }} />
      <EmptyView
        message="Nie ma takiej strony w aplikacji. Mogła zostać usunięta albo link jest nieaktualny."
        actionLabel="Przejdź do wiadomości"
        onAction={() => (router.canDismiss() ? router.dismissAll() : router.replace('/'))}
      />
    </>
  );
}
