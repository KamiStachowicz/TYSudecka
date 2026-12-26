import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { type ColorValue, Pressable, StyleSheet, Text, View } from 'react-native';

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

function BrandTitle() {
  return (
    <View style={styles.brand}>
      <Image source={logo} style={styles.logo} contentFit="contain" />
      <Text style={styles.brandText} numberOfLines={1}>
        TV Sudecka
      </Text>
    </View>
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
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: c.header },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        headerRight: HeaderButtons,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.tabBar, borderTopColor: c.border },
        sceneStyle: { backgroundColor: c.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Wiadomości', headerTitle: BrandTitle, tabBarIcon: icon('newspaper-outline') }}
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
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 34, height: 30 },
  brandText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 16, marginRight: 14 },
});
