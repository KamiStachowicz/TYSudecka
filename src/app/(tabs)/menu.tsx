import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { type ComponentProps, useEffect, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

import { SectionTitle, SettingRow } from '@/components/SettingRow';
import { CATEGORY_GROUPS } from '@/lib/categories';
import { hasSchedule } from '@/lib/feeds';
import { COLUMN } from '@/lib/layout';
import { useSettings, useStyles, useTheme } from '@/lib/settings';
import { CONTACT_URL, FACEBOOK_URL, type Palette, SITE_URL, YOUTUBE_CHANNEL_URL } from '@/lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const LINKS: { label: string; url: string; icon: IconName }[] = [
  { label: 'Kontakt', url: CONTACT_URL, icon: 'mail-outline' },
  { label: 'Facebook', url: FACEBOOK_URL, icon: 'logo-facebook' },
  { label: 'YouTube', url: YOUTUBE_CHANNEL_URL, icon: 'logo-youtube' },
  { label: 'Strona tvsudecka.pl', url: SITE_URL, icon: 'globe-outline' },
];

// Długie grupy są zwinięte, dopóki ktoś ich nie rozwinie.
const COLLAPSIBLE = ['Sport', 'Miejscowości'];

export default function MenuScreen() {
  const styles = useStyles(makeStyles);
  const { c } = useTheme();
  const { settings } = useSettings();
  const towns = settings.favouriteTowns.length;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const sections = CATEGORY_GROUPS.map((g) =>
    COLLAPSIBLE.includes(g.title) && !open[g.title] ? { ...g, data: [] } : g,
  );
  // Pusta ramówka („Brak programu na ten dzień”) to dla recenzenta Apple treść zastępcza, więc pozycję ukrywamy.
  const [showSchedule, setShowSchedule] = useState(false);
  useEffect(() => {
    let active = true;
    hasSchedule().then((has) => active && setShowSchedule(has));
    return () => {
      active = false;
    };
  }, []);

  return (
    <SectionList
      style={styles.list}
      contentContainerStyle={styles.content}
      sections={sections}
      keyExtractor={(cat, i) => `${cat.id}-${i}`}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View>
          <SectionTitle>Dla Ciebie</SectionTitle>
          <SettingRow
            first
            icon="star-outline"
            label="Moje miejscowości"
            detail={towns ? String(towns) : undefined}
            onPress={() => router.push('/miejscowosci')}
          />
          {showSchedule && <SettingRow icon="tv-outline" label="Program TV" onPress={() => router.push('/ramowka')} />}
          <SettingRow icon="camera-outline" label="Wyślij info do redakcji" onPress={() => router.push('/wyslij')} />
          <SettingRow icon="search-outline" label="Szukaj artykułów" onPress={() => router.push('/szukaj')} />
          <SettingRow icon="settings-outline" label="Ustawienia" onPress={() => router.push('/ustawienia')} />
          <SettingRow
            last
            icon="shield-checkmark-outline"
            label="Polityka prywatności"
            onPress={() => router.push('/prywatnosc')}
          />
        </View>
      }
      renderSectionHeader={({ section }) => {
        if (!COLLAPSIBLE.includes(section.title)) return <SectionTitle>{section.title}</SectionTitle>;
        const all = CATEGORY_GROUPS.find((g) => g.title === section.title)?.data.length ?? 0;
        const isOpen = !!open[section.title];
        return (
          <View style={styles.collapsible}>
            <SettingRow
              first
              last={!isOpen}
              icon={section.title === 'Sport' ? 'football-outline' : 'location-outline'}
              label={section.title}
              detail={String(all)}
              trailing={<Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />}
              onPress={() => setOpen((prev) => ({ ...prev, [section.title]: !isOpen }))}
            />
          </View>
        );
      }}
      renderItem={({ item, index, section }) => {
        const first = index === 0;
        // W sekcji "Sport" pierwsza pozycja to cały dział, więc nagłówek ekranu to "Sport".
        const title = section.title === 'Sport' && first ? 'Sport' : item.name;
        return (
          <SettingRow
            first={first && !COLLAPSIBLE.includes(section.title)}
            last={index === section.data.length - 1}
            label={item.name}
            onPress={() => router.push({ pathname: '/dzial/[id]', params: { id: item.id, name: title } })}
          />
        );
      }}
      ListFooterComponent={
        <View>
          <SectionTitle>Telewizja Sudecka</SectionTitle>
          {LINKS.map((l, i) => (
            <SettingRow
              key={l.url}
              first={i === 0}
              last={i === LINKS.length - 1}
              icon={l.icon}
              label={l.label}
              trailing="external"
              onPress={() => WebBrowser.openBrowserAsync(l.url)}
            />
          ))}
          <Text style={[styles.note, { color: c.muted }]}>Treści pochodzą z serwisu tvsudecka.pl.</Text>
        </View>
      }
    />
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    list: { flex: 1, backgroundColor: c.background },
    content: { ...COLUMN, padding: 16, paddingBottom: 32 },
    note: { textAlign: 'center', fontSize: 12, marginTop: 20 },
    collapsible: { marginTop: 18 },
  });
