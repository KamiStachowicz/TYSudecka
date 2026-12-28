import Ionicons from '@expo/vector-icons/Ionicons';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { COLUMN } from '@/lib/layout';
import { useStyles, useTheme } from '@/lib/settings';
import { NEWSROOM_EMAIL, type Palette, PRIVACY_URL } from '@/lib/theme';

// Polityka prywatności aplikacji. Apple wymaga jej w aplikacji i w App Store Connect. W wersji web ten ekran
// ma własny adres (/prywatnosc), który można podać w App Store Connect jako „Privacy Policy URL”.
// Opis musi zgadzać się z tym, co aplikacja naprawdę robi: przy każdej nowej funkcji zbierającej dane trzeba go poprawić.
const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'W skrócie',
    body: [
      'Aplikacja nie wymaga zakładania konta, nie wyświetla reklam i nie zbiera statystyk o tym, co czytasz lub oglądasz.',
      'Aplikacja nie przesyła nikomu danych o Tobie ani o Twoim telefonie. Wyjątkiem jest informacja, którą wyślesz do redakcji (opis niżej).',
    ],
  },
  {
    title: 'Co zostaje w telefonie',
    body: [
      'Ustawienia (wygląd, rozmiar tekstu, powiadomienia, wybrane miejscowości) i zapisane artykuły są przechowywane tylko w pamięci Twojego telefonu. Usunięcie aplikacji kasuje je razem z nią.',
    ],
  },
  {
    title: 'Skąd pochodzą treści',
    body: [
      'Artykuły aplikacja pobiera z serwisu tvsudecka.pl, a filmy i transmisję na żywo z YouTube. Jak przy otwieraniu każdej strony internetowej, te serwery widzą przy tym adres IP Twojego połączenia. Przy odtwarzaniu filmu obowiązują zasady prywatności Google (YouTube).',
    ],
  },
  {
    title: 'Powiadomienia',
    body: [
      'Powiadomienia są włączane tylko na Twoją prośbę. Telefon sam co jakiś czas sprawdza listę nowych artykułów i pokazuje powiadomienie. Nie zapisujemy identyfikatora Twojego urządzenia i nie korzystamy z zewnętrznej usługi wysyłania powiadomień.',
    ],
  },
  {
    title: 'Wyślij info do redakcji',
    body: [
      `Gdy wysyłasz informację, aplikacja otwiera Twój program pocztowy z gotową wiadomością na adres ${NEWSROOM_EMAIL}. Wiadomość wysyłasz ze swojej skrzynki, a przed wysłaniem możesz ją zmienić albo zrezygnować.`,
      'Aplikacja ma dostęp tylko do zdjęć i filmów, które wybierzesz do załączenia. Dane z wiadomości (adres e-mail, treść, imię, telefon, załączniki) trafiają do redakcji Telewizji Sudeckiej i są przetwarzane zgodnie z jej polityką prywatności.',
    ],
  },
  {
    title: 'Kontakt',
    body: [`W sprawach prywatności napisz na ${NEWSROOM_EMAIL}.`],
  },
];

export default function PrivacyScreen() {
  const styles = useStyles(makeStyles);
  const { c } = useTheme();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Polityka prywatności aplikacji Telewizja Sudecka</Text>
      <Text style={styles.updated}>Obowiązuje od 16 grudnia 2026 r.</Text>

      {SECTIONS.map((s) => (
        <View key={s.title} style={styles.section}>
          <Text style={styles.heading}>{s.title}</Text>
          {s.body.map((p, i) => (
            <Text key={i} style={styles.paragraph}>
              {p}
            </Text>
          ))}
        </View>
      ))}

      <Pressable
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
        accessibilityRole="link"
        onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)}>
        <Ionicons name="document-text-outline" size={20} color={c.primary} />
        <Text style={styles.buttonText}>Pełna polityka prywatności na tvsudecka.pl</Text>
        <Ionicons name="open-outline" size={16} color={c.muted} />
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
        accessibilityRole="link"
        onPress={() => Linking.openURL(`mailto:${NEWSROOM_EMAIL}`)}>
        <Ionicons name="mail-outline" size={20} color={c.primary} />
        <Text style={styles.buttonText}>{NEWSROOM_EMAIL}</Text>
        <Ionicons name="open-outline" size={16} color={c.muted} />
      </Pressable>
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    content: { ...COLUMN, padding: 18, paddingBottom: 40, gap: 4 },
    title: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: c.text },
    updated: { fontSize: 13, color: c.muted, marginTop: 4, marginBottom: 8 },
    section: { marginTop: 14, gap: 6 },
    heading: { fontSize: 17, fontWeight: '700', color: c.text },
    paragraph: { fontSize: 15, lineHeight: 22, color: c.text },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 14,
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    buttonText: { flex: 1, color: c.text, fontWeight: '600', fontSize: 15 },
  });
