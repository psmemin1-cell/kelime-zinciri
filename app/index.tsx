import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isRunFinished, solvedCount } from '../src/game/engine';
import { effectiveStreak } from '../src/game/stats';
import { useGameStore } from '../src/store/useGameStore';
import { useColors } from '../src/theme/useColors';
import { Button } from '../src/ui/Button';
import { Chain } from '../src/ui/Chain';

function untilMidnight(now: Date): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const s = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

function Logo() {
  const c = useColors();
  const letters = ['K', 'E', 'L', 'İ', 'M', 'E'];
  return (
    <View style={styles.logo} accessible accessibilityRole="header" accessibilityLabel="Kelime Zinciri">
      <View style={styles.logoRow}>
        {letters.map((l, i) => {
          const m = i === 0 || i === 3 ? c.mark.green : i === 4 ? c.mark.yellow : null;
          return (
            <View
              key={i}
              style={[
                styles.logoTile,
                { backgroundColor: m ? m.bg : c.surface, borderColor: m ? m.bg : c.borderStrong },
              ]}
            >
              <Text style={[styles.logoLetter, { color: m ? m.ink : c.ink }]}>{l}</Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.logoSub, { color: c.accent }]}>ZİNCİRİ</Text>
    </View>
  );
}

export default function Home() {
  const c = useColors();
  const ready = useGameStore((s) => s.ready);
  const today = useGameStore((s) => s.today);
  const daily = useGameStore((s) => s.daily);
  const free = useGameStore((s) => s.free);
  const stats = useGameStore((s) => s.stats);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const todays = daily && daily.date === today ? daily : null;
  const done = !!todays && isRunFinished(todays);
  const inProgress = !!todays && !done;
  const freeInProgress = !!free && !isRunFinished(free);
  const streak = todays ? effectiveStreak(stats.daily[todays.mode], today) : 0;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]}>
      <View style={styles.top}>
        <Logo />
        <Text style={[styles.tagline, { color: c.inkMuted }]}>
          Her gün 9 kelime: 4, 5 ve 6 harfliden üçer tane. Tahmin hakkı harf sayısı kadar.
        </Text>
      </View>

      <View style={styles.main}>
        {!ready ? null : done ? (
          <View style={[styles.doneCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.doneTitle, { color: c.ink }]}>Bugün tamamlandı</Text>
            <Text style={[styles.doneSummary, { color: c.ink }]}>
              {solvedCount(todays!)}/9 kelime · {todays!.totalPoints} puan
              {streak > 0 ? ` · ${streak} gün seri` : ''}
            </Text>
            <View style={{ marginVertical: 10 }}>
              <Chain words={todays!.words} current={-1} />
            </View>
            <Text style={[styles.countdown, { color: c.inkMuted }]} accessibilityLabel={`Yeni tura ${untilMidnight(now)}`}>
              Yeni tur: {untilMidnight(now)}
            </Text>
            <Button
              title="Sonucu gör"
              onPress={() => router.push({ pathname: '/game', params: { kind: 'daily' } })}
              style={{ marginTop: 12, alignSelf: 'stretch' }}
            />
          </View>
        ) : (
          <Button
            variant="primary"
            title={inProgress ? `Devam et · ${todays!.currentIndex + 1}/9` : 'Günlük turu oyna'}
            onPress={() => router.push({ pathname: '/game', params: { kind: 'daily' } })}
          />
        )}
      </View>

      <View style={styles.secondary}>
        <Button
          title={freeInProgress ? `Serbest oyuna devam · ${free!.currentIndex + 1}/9` : 'Serbest oyun'}
          subtitle={freeInProgress ? undefined : 'Sınırsız tur, seriyi etkilemez'}
          onPress={() => router.push({ pathname: '/game', params: { kind: 'free' } })}
          disabled={!ready}
        />
        {freeInProgress && (
          <Button
            title="Yeni serbest tur"
            variant="ghost"
            onPress={() => router.push({ pathname: '/game', params: { kind: 'free', fresh: '1' } })}
          />
        )}
        <View style={styles.pair}>
          <Button title="İstatistik" onPress={() => router.push('/stats')} style={styles.half} />
          <Button title="Ayarlar" onPress={() => router.push('/settings')} style={styles.half} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20 },
  top: { alignItems: 'center', paddingTop: 40 },
  logo: { alignItems: 'center' },
  logoRow: { flexDirection: 'row', gap: 5 },
  logoTile: { width: 42, height: 42, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { fontSize: 22, fontWeight: '900' },
  logoSub: { fontSize: 18, fontWeight: '900', letterSpacing: 10, marginTop: 8, marginLeft: 10 },
  tagline: { textAlign: 'center', fontSize: 14, lineHeight: 20, marginTop: 18, maxWidth: 300 },
  main: { flex: 1, justifyContent: 'center' },
  doneCard: { borderRadius: 18, borderWidth: 1, padding: 18, alignItems: 'center' },
  doneTitle: { fontSize: 22, fontWeight: '900' },
  doneSummary: { fontSize: 16, fontWeight: '600', marginTop: 4 },
  countdown: { fontSize: 14, fontVariant: ['tabular-nums'] },
  secondary: { gap: 10, paddingBottom: 20 },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
