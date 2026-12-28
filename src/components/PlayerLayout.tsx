import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles } from '@/lib/settings';
import type { Palette } from '@/lib/theme';

// Ekran z odtwarzaczem. W pionie film jest na górze, a opis pod nim. W poziomie film wypełnia wysokość ekranu,
// a opis i przyciski są obok, więc wszystko widać bez przewijania.
// ratio: szerokość / wysokość filmu (16/9, a dla Shorts 9/16).
export function PlayerLayout({ ratio, player, children }: { ratio: number; player: ReactNode; children: ReactNode }) {
  const styles = useStyles(makeStyles);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  const width = area?.width ?? window.width;
  const height = area?.height ?? window.height * 0.75;
  const side = window.width > window.height;

  let playerWidth: number;
  if (side) playerWidth = Math.min(height * ratio, (width - insets.left - insets.right) * (ratio > 1 ? 0.66 : 0.5));
  // Pod pionowym filmem musi zmieścić się tytuł i przycisk.
  else playerWidth = Math.min(width, height * (ratio > 1 ? 1 : 0.76) * ratio);
  const playerStyle = { width: playerWidth, height: playerWidth / ratio };

  // Drzewo widoków jest w obu układach takie samo, żeby obrót telefonu nie zaczynał filmu od początku.
  return (
    <View
      style={[styles.screen, side && styles.row, side && { paddingLeft: insets.left, paddingRight: insets.right }]}
      onLayout={(e) => setArea(e.nativeEvent.layout)}>
      <View style={[styles.stage, side && styles.stageSide]}>
        <View style={playerStyle}>{player}</View>
      </View>
      <ScrollView style={styles.info} contentContainerStyle={styles.infoContent}>
        {children}
      </ScrollView>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    row: { flexDirection: 'row' },
    stage: { alignItems: 'center', backgroundColor: '#000' },
    stageSide: { justifyContent: 'center' },
    info: { flex: 1 },
    infoContent: { padding: 18, paddingBottom: 28, gap: 12 },
  });
