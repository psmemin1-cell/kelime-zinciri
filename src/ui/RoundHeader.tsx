import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ROUND_SIZE } from '../game/engine';
import { MODE_LABEL } from '../game/timer';
import type { Run } from '../game/types';
import { useColors } from '../theme/useColors';
import { Chain } from './Chain';

export function RoundHeader({ run, onBack }: { run: Run; onBack: () => void }) {
  const c = useColors();
  const idx = Math.min(run.currentIndex, ROUND_SIZE - 1);
  const word = run.words[idx];
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Ana ekrana dön"
          hitSlop={8}
          style={styles.back}
        >
          <Text style={[styles.backText, { color: c.ink }]}>‹</Text>
        </Pressable>
        <View style={styles.center}>
          <Text style={[styles.title, { color: c.ink }]} accessibilityRole="header">
            Kelime {idx + 1}/{ROUND_SIZE} · {word.length} harf
          </Text>
          <Text style={[styles.sub, { color: c.inkMuted }]}>
            {run.kind === 'daily' ? 'Günlük tur' : 'Serbest oyun'} · {MODE_LABEL[run.mode]}
          </Text>
        </View>
        <View style={styles.points} accessible accessibilityLabel={`${run.totalPoints} puan`}>
          <Text style={[styles.pointsValue, { color: c.ink }]}>{run.totalPoints}</Text>
          <Text style={[styles.pointsLabel, { color: c.inkMuted }]}>puan</Text>
        </View>
      </View>
      <View style={styles.chain}>
        <Chain words={run.words} current={run.currentIndex} size="sm" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 12, paddingTop: 4, paddingBottom: 6 },
  top: { flexDirection: 'row', alignItems: 'center' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 34, lineHeight: 38, fontWeight: '400' },
  center: { flex: 1, alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 1 },
  points: { width: 56, alignItems: 'flex-end' },
  pointsValue: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pointsLabel: { fontSize: 11 },
  chain: { alignItems: 'center', marginTop: 6 },
});
