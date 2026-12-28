import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useIsFocused } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { HtmlView } from '@/components/HtmlView';
import { PlayerLayout } from '@/components/PlayerLayout';
import { LIVE_ERROR, LIVE_OFF, LIVE_ON, youtubeLiveHtml } from '@/lib/html';
import { type Palette, LIVE_EMBED_URL, SITE_URL, YOUTUBE_CHANNEL_URL } from '@/lib/theme';
import { useStyles, useTheme } from '@/lib/settings';

// unknown: YouTube nie odpowiedział, więc pokazujemy zwykły odtwarzacz, żeby nikt nie przegapił transmisji.
type LiveStatus = 'checking' | 'on' | 'off' | 'unknown';

const CHECK_TIMEOUT_MS = 10000;

export default function LiveScreen() {
  const styles = useStyles(makeStyles);
  const { c } = useTheme();
  const html = useMemo(
    () => youtubeLiveHtml(LIVE_EMBED_URL, Platform.OS === 'web' ? window.location.origin : SITE_URL),
    [],
  );
  const [status, setStatus] = useState<LiveStatus>('checking');
  // Zmiana klucza ładuje odtwarzacz od nowa, czyli sprawdza transmisję jeszcze raz.
  const [attempt, setAttempt] = useState(0);
  // Poza zakładką odtwarzacza nie ma, żeby dźwięk nie grał w tle razem z innym filmem.
  // Po powrocie ładuje się od nowa, więc przy okazji sprawdza, czy transmisja trwa.
  const focused = useIsFocused();
  const [wasFocused, setWasFocused] = useState(focused);
  if (focused !== wasFocused) {
    setWasFocused(focused);
    if (focused) setStatus('checking');
  }

  useEffect(() => {
    if (status !== 'checking' || !focused) return;
    const timer = setTimeout(() => setStatus('unknown'), CHECK_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status, attempt, focused]);

  const check = useCallback(() => {
    setStatus('checking');
    setAttempt((n) => n + 1);
  }, []);

  const onMessage = useCallback((data: string) => {
    if (data === LIVE_ON) setStatus('on');
    else if (data === LIVE_OFF) setStatus('off');
    else if (data === LIVE_ERROR) setStatus('unknown');
  }, []);

  const off = status === 'off';

  return (
    <PlayerLayout
      ratio={16 / 9}
      player={
        <View style={styles.player}>
          {!off && focused && <HtmlView key={attempt} html={html} onMessage={onMessage} />}
          {status === 'checking' && (
            <View style={styles.cover}>
              <ActivityIndicator size="large" color="#fff" />
            </View>
          )}
          {off && (
            <View style={styles.cover}>
              <Ionicons name="videocam-off-outline" size={36} color="#fff" />
              <Text style={styles.coverText}>Aktualnie nie nadajemy na żywo</Text>
            </View>
          )}
        </View>
      }>
      {status === 'on' && (
        <View style={styles.badge}>
          <View style={styles.dot} />
          <Text style={styles.badgeText}>NA ŻYWO</Text>
        </View>
      )}
      <Text style={styles.title}>Telewizja Sudecka</Text>
      <Text style={styles.text}>
        {off
          ? 'Gdy ruszy transmisja, zobaczysz ją w tym miejscu. Do tego czasu zajrzyj do najnowszych filmów.'
          : 'Transmisja na żywo z kanału Telewizji Sudeckiej.'}
      </Text>
      {off && (
        <>
          <Pressable style={[styles.button, styles.videos]} onPress={() => router.navigate('/wideo')}>
            <Ionicons name="play-circle-outline" size={20} color="#fff" />
            <Text style={styles.buttonText}>Zobacz najnowsze filmy</Text>
          </Pressable>
          <Pressable style={[styles.button, styles.outline]} onPress={check}>
            <Ionicons name="refresh" size={20} color={c.text} />
            <Text style={[styles.buttonText, { color: c.text }]}>Sprawdź ponownie</Text>
          </Pressable>
        </>
      )}
      {!off && (
        <Pressable style={styles.button} onPress={() => WebBrowser.openBrowserAsync(YOUTUBE_CHANNEL_URL)}>
          <Ionicons name="logo-youtube" size={20} color="#fff" />
          <Text style={styles.buttonText}>Otwórz kanał w YouTube</Text>
        </Pressable>
      )}
    </PlayerLayout>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    player: { flex: 1, backgroundColor: '#000' },
    cover: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      padding: 16,
      backgroundColor: '#000',
    },
    coverText: { color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      backgroundColor: colors.live,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 6,
    },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
    badgeText: { color: '#fff', fontWeight: '700', fontSize: 12, letterSpacing: 0.5 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text },
    text: { fontSize: 15, lineHeight: 22, color: colors.muted },
    button: {
      marginTop: 6,
      flexDirection: 'row',
      gap: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.live,
      padding: 14,
      borderRadius: 12,
    },
    videos: { backgroundColor: colors.button },
    outline: { marginTop: 0, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  });
