import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { displayDate } from '../game/dailySeed';
import { solvedCount } from '../game/engine';
import { shareText } from '../game/share';
import { MODE_LABEL } from '../game/timer';
import type { Run } from '../game/types';
import { useColors } from '../theme/useColors';
import { cachedMeaning, isOnline } from '../words/meaning';
import { Button } from './Button';
import { Chain } from './Chain';
import { MeaningSheet } from './MeaningSheet';

type Props = {
  run: Run;
  onHome: () => void;
  onNewFree?: () => void;
  onCopied: () => void;
};

export function ResultSheet({ run, onHome, onNewFree, onCopied }: Props) {
  const c = useColors();
  const [online, setOnline] = useState(false);
  const [cached, setCached] = useState<Record<string, boolean>>({});
  const [meaningOf, setMeaningOf] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    isOnline().then((o) => alive && setOnline(o));
    Promise.all(run.words.map(async (w) => [w.answer, !!(await cachedMeaning(w.answer))] as const)).then(
      (pairs) => alive && setCached(Object.fromEntries(pairs)),
    );
    return () => {
      alive = false;
    };
  }, [run]);

  const share = async () => {
    await Clipboard.setStringAsync(shareText(run));
    onCopied();
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.head}>
        <Text style={[styles.kicker, { color: c.inkMuted }]}>
          {run.kind === 'daily' ? `Günlük tur · ${displayDate(run.date)}` : 'Serbest oyun'}
        </Text>
        <Text style={[styles.score, { color: c.ink }]} accessibilityRole="header">
          {run.totalPoints} puan
        </Text>
        <Text style={[styles.summary, { color: c.ink }]}>
          {solvedCount(run)}/9 kelime · {MODE_LABEL[run.mode]}
        </Text>
        <View style={{ marginTop: 12 }}>
          <Chain words={run.words} current={-1} />
        </View>
      </Animated.View>

      <View style={[styles.list, { backgroundColor: c.surface, borderColor: c.border }]}>
        {run.words.map((w, i) => {
          const showMeaning = online || cached[w.answer];
          return (
            <View
              key={i}
              style={[styles.item, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}
            >
              <Text style={[styles.idx, { color: c.inkMuted }]}>{i + 1}</Text>
              <Text style={[styles.word, { color: c.ink }]}>{w.answer}</Text>
              <Text
                style={[styles.tries, { color: w.status === 'solved' ? c.ink : c.inkMuted }]}
                accessibilityLabel={w.status === 'solved' ? `${w.guesses.length}. tahminde bulundu` : 'kaçırıldı'}
              >
                {w.status === 'solved' ? `${w.guesses.length}/${w.length}` : '—'}
              </Text>
              <Text style={[styles.pts, { color: c.inkMuted }]}>{w.points}</Text>
              {showMeaning ? (
                <Pressable
                  onPress={() => setMeaningOf(w.answer)}
                  accessibilityRole="button"
                  accessibilityLabel={`${w.answer} kelimesinin anlamını gör`}
                  style={[styles.meaningBtn, { borderColor: c.border }]}
                >
                  <Text style={[styles.meaningText, { color: c.accent }]}>Anlamını gör</Text>
                </Pressable>
              ) : (
                <View style={styles.meaningBtnPlaceholder} />
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Button title="Sonucu paylaş" subtitle="Panoya kopyalar, kelimeleri göstermez" variant="primary" onPress={share} />
        {onNewFree && <Button title="Yeni serbest tur" onPress={onNewFree} />}
        <Button title="Ana ekran" variant="ghost" onPress={onHome} />
      </View>
      <MeaningSheet word={meaningOf} onClose={() => setMeaningOf(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 32, gap: 16 },
  head: { alignItems: 'center', paddingTop: 8 },
  kicker: { fontSize: 14, fontWeight: '600' },
  score: { fontSize: 40, fontWeight: '900', marginTop: 2 },
  summary: { fontSize: 16, fontWeight: '600' },
  list: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, minHeight: 48 },
  idx: { width: 18, fontSize: 13, fontVariant: ['tabular-nums'] },
  word: { flex: 1, fontSize: 16, fontWeight: '800', letterSpacing: 1.5 },
  tries: { width: 40, fontSize: 15, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  pts: { width: 34, fontSize: 13, textAlign: 'right', fontVariant: ['tabular-nums'] },
  meaningBtn: { marginLeft: 8, paddingHorizontal: 8, minHeight: 36, justifyContent: 'center', borderRadius: 8, borderWidth: 1 },
  meaningBtnPlaceholder: { width: 0 },
  meaningText: { fontSize: 12, fontWeight: '700' },
  actions: { gap: 10 },
});
