import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { type ColorValue, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLandscape } from '@/lib/layout';
import { useSaved } from '@/lib/saved';
import { useTheme } from '@/lib/settings';

type IconName = ComponentProps<typeof Ionicons>['name'];

const logo = require('../../../assets/brand/logo-white.webp');

const icon = (name: IconName) => {
  const TabIcon = ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color as string} size={size} />
  );
  return TabIcon;
};

// Napis „Telewizja Sudecka” jest częścią logo, więc logo musi być na tyle duże, żeby dało się go przeczytać.
// Proporcje pliku logo-white.webp: 700 × 610. W poziomie telefon ma mało miejsca w pionie, więc logo jest mniejsze.
const LOGO_RATIO = 700 / 610;
const LOGO_HEIGHT = { portrait: 64, landscape: 50 };
const LOGO_MARGIN = { portrait: 7, landscape: 4 };

function BrandTitle() {
  const size = LOGO_HEIGHT[useLandscape() ? 'landscape' : 'portrait'];
  return (
    <Image
      source={logo}
      style={{ height: size, width: size * LOGO_RATIO }}
      contentFit="contain"
      accessibilityLabel="Telewizja Sudecka"
    />
  );
}

function HeaderButtons() {
  return (
    <View style={styles.headerButtons}>
      <Pressable onPress={() => router.push('/szukaj')} hitSlop={8} accessibilityLabel="Szukaj">
        <Ionicons name="search" size={22} color="#fff" />
      </Pressable>
    </View>
  );
}

export default function TabLayout() {
  const { c } = useTheme();
  const { saved } = useSaved();
  const insets = useSafeAreaInsets();
  const layout = useLandscape() ? 'landscape' : 'portrait';
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: c.header },
        headerTintColor: '#fff',
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700' },
        headerRight: HeaderButtons,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        // Przy dużej czcionce w telefonie „Wiadomości” nie mieszczą się w zakładce i zamiast napisu jest „Wiadomo...”.
        tabBarAllowFontScaling: false,
        // Domyślna wysokość ucina ogonki liter w podpisach na telefonach bez paska gestów.
        tabBarStyle: {
          backgroundColor: c.tabBar,
          borderTopColor: c.border,
          height: (layout === 'landscape' ? 48 : 58) + insets.bottom,
        },
        sceneStyle: { backgroundColor: c.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Wiadomości',
          headerTitle: BrandTitle,
          headerTitleAlign: 'center',
          headerStyle: {
            backgroundColor: c.header,
            height: insets.top + LOGO_HEIGHT[layout] + 2 * LOGO_MARGIN[layout],
          },
          tabBarIcon: icon('newspaper-outline'),
        }}
      />
      <Tabs.Screen name="wideo" options={{ title: 'Wideo', tabBarIcon: icon('play-circle-outline') }} />
      <Tabs.Screen
        name="na-zywo"
        options={{ title: 'Na żywo', tabBarIcon: icon('radio-outline'), tabBarActiveTintColor: c.live }}
      />
      <Tabs.Screen
        name="zapisane"
        options={{
          title: 'Zapisane',
          tabBarIcon: icon('bookmark-outline'),
          tabBarBadge: saved.length ? saved.length : undefined,
          tabBarBadgeStyle: { backgroundColor: c.button, fontSize: 11 },
        }}
      />
      <Tabs.Screen name="menu" options={{ title: 'Menu', tabBarIcon: icon('menu-outline') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 16, marginRight: 14 },
});
