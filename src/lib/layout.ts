import { useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Kolumna na szerokim ekranie (telefon w poziomie, tablet): menu, ustawienia i formularze nie rozciągają się
// na całą szerokość. Na telefonie w pionie nic nie zmienia.
export const COLUMN: ViewStyle = { width: '100%', maxWidth: 640, alignSelf: 'center' };

export function useLandscape() {
  const { width, height } = useWindowDimensions();
  return width > height;
}

// Od tej szerokości duże kafelki mają zdjęcie z lewej, a tekst z prawej. Inaczej zdjęcie 16:9 zajmuje w poziomie
// cały ekran i nie widać tytułu.
export function useWide() {
  return useWindowDimensions().width >= 600;
}

// Wiersze list artykułów i filmów. Marginesy omijają wycięcie na kamerę i pasek nawigacji, gdy telefon leży w poziomie.
export function useListColumn(): ViewStyle {
  const insets = useSafeAreaInsets();
  return { width: '100%', maxWidth: 900, alignSelf: 'center', paddingLeft: insets.left, paddingRight: insets.right };
}
