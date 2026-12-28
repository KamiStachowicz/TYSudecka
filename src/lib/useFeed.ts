import { useCallback, useEffect, useRef, useState } from 'react';

// Wspólna obsługa ładowania, odświeżania i błędów dla list z kanałów RSS.
export function useFeed<T>(load: () => Promise<T[]>, deps: unknown[]) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Po szybkim przełączeniu działu wolniejsza odpowiedź poprzedniego nie może podmienić listy.
  const requestId = useRef(0);

  const run = useCallback(async (isRefresh: boolean) => {
    const id = ++requestId.current;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    if (!isRefresh) setError(null);
    try {
      const loaded = await load();
      if (id !== requestId.current) return;
      setItems(loaded);
      setError(null);
    } catch {
      // Nieudane odświeżenie (np. bez internetu) zostawia wczytaną listę, zamiast zastępować ją błędem.
      if (id === requestId.current && !isRefresh) {
        setError('Nie udało się pobrać danych. Sprawdź połączenie z internetem.');
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
    // Zależności podaje wywołujący (np. [kategoria]), jak w useEffect.
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  }, deps);

  useEffect(() => {
    run(false);
  }, [run]);

  return { items, loading, refreshing, error, refresh: () => run(true), retry: () => run(false) };
}
