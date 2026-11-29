import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useGameStore } from '../src/store/useGameStore';
import { useSettingsStore } from '../src/store/useSettingsStore';
import { useColors, useScheme } from '../src/theme/useColors';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const c = useColors();
  const scheme = useScheme();
  const ready = useGameStore((s) => s.ready);
  const settingsLoaded = useSettingsStore((s) => s.loaded);

  useEffect(() => {
    void useSettingsStore.getState().load().then(() => useGameStore.getState().init());
  }, []);

  useEffect(() => {
    if (ready && settingsLoaded) SplashScreen.hide();
  }, [ready, settingsLoaded]);

  // Arka plana alınınca süre durur ve kaydedilir; öne gelince kaldığı yerden devam eder.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      const g = useGameStore.getState();
      if (st === 'active') {
        void g.refreshToday();
        g.resume();
        // Kelime listesi arka planda, sessizce güncellenir (en fazla günde bir kez).
        void g.checkWordlist(false).catch(() => undefined);
      } else {
        g.pause();
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.ink,
          headerTitleStyle: { fontWeight: '800' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Kelime Zinciri' }} />
        <Stack.Screen name="game" options={{ headerShown: false, title: 'Oyun', gestureEnabled: false }} />
        <Stack.Screen name="stats" options={{ title: 'İstatistik' }} />
        <Stack.Screen name="settings" options={{ title: 'Ayarlar' }} />
        <Stack.Screen name="licenses" options={{ title: 'Lisanslar' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
