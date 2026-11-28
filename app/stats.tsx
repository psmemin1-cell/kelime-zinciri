import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { effectiveStreak } from '../src/game/stats';
import { MODE_LABEL } from '../src/game/timer';
import type { Len, Mode, RunKind } from '../src/game/types';
import { useGameStore } from '../src/store/useGameStore';
import { useColors } from '../src/theme/useColors';

function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const c = useColors();
  return (
    <View style={[styles.seg, { backgroundColor: c.surfaceAlt }]} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segItem, active && { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <Text style={[styles.segText, { color: active ? c.ink : c.inkMuted }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function StatsScreen() {
  const c = useColors();
  const stats = useGameStore((s) => s.stats);
  const today = useGameStore((s) => s.today);
  const [timed, setTimed] = useState<'untimed' | 'timed'>('untimed');
  const [timedMode, setTimedMode] = useState<Mode>('relaxed');
  const [kind, setKind] = useState<RunKind>('daily');
  const mode: Mode = timed === 'untimed' ? 'untimed' : timedMode;
  const s = stats[kind][mode];
  const avg = s.runsPlayed ? (s.wordsSolved / s.runsPlayed).toFixed(1).replace('.', ',') : '—';

  const tiles: { label: string; value: string }[] = [
    { label: 'Oynanan tur', value: String(s.runsPlayed) },
    { label: 'Ort. bulunan kelime', value: avg },
    { label: 'En iyi puan', value: String(s.bestScore) },
  ];
  if (kind === 'daily') {
    tiles.push({ label: 'Seri', value: String(effectiveStreak(s, today)) });
    tiles.push({ label: 'En uzun seri', value: String(s.maxStreak) });
  }

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.wrap}>
      <Segmented
        label="Süre"
        value={timed}
        onChange={setTimed}
        options={[
          { value: 'untimed', label: 'Süresiz' },
          { value: 'timed', label: 'Süreli' },
        ]}
      />
      {timed === 'timed' && (
        <Segmented
          label="Süreli zorluk"
          value={timedMode}
          onChange={setTimedMode}
          options={[
            { value: 'relaxed', label: 'Rahat' },
            { value: 'hard', label: 'Zorlu' },
          ]}
        />
      )}
      <Segmented
        label="Tur türü"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'daily', label: 'Günlük' },
          { value: 'free', label: 'Serbest' },
        ]}
      />

      <Text style={[styles.caption, { color: c.inkMuted }]}>
        {kind === 'daily' ? 'Günlük turlar' : 'Serbest oyun (seriyi etkilemez)'} · {MODE_LABEL[mode]}
      </Text>

      <View style={styles.grid}>
        {tiles.map((t) => (
          <View
            key={t.label}
            style={[styles.tile, { backgroundColor: c.surface, borderColor: c.border }]}
            accessible
            accessibilityLabel={`${t.label}: ${t.value}`}
          >
            <Text style={[styles.tileValue, { color: c.ink }]}>{t.value}</Text>
            <Text style={[styles.tileLabel, { color: c.inkMuted }]}>{t.label}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.section, { color: c.ink }]}>Uzunluk başına başarı</Text>
      <View style={[styles.bars, { backgroundColor: c.surface, borderColor: c.border }]}>
        {([4, 5, 6] as Len[]).map((len) => {
          const b = s.byLength[len];
          const rate = b.played ? b.solved / b.played : 0;
          const pct = Math.round(rate * 100);
          return (
            <View
              key={len}
              style={styles.barRow}
              accessible
              accessibilityLabel={`${len} harf: yüzde ${pct}, ${b.solved} / ${b.played}`}
            >
              <Text style={[styles.barLabel, { color: c.ink }]}>{len} harf</Text>
              <View style={[styles.barTrack, { backgroundColor: c.surfaceAlt }]}>
                <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: c.accent }]} />
              </View>
              <Text style={[styles.barValue, { color: c.inkMuted }]}>
                %{pct} · {b.solved}/{b.played}
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  seg: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  segItem: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  segText: { fontSize: 15, fontWeight: '700' },
  caption: { fontSize: 13, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '30%', borderRadius: 14, borderWidth: 1, padding: 12, alignItems: 'center' },
  tileValue: { fontSize: 26, fontWeight: '900', fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 12, textAlign: 'center', marginTop: 2 },
  section: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  bars: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 52, fontSize: 14, fontWeight: '700' },
  barTrack: { flex: 1, height: 14, borderRadius: 7, overflow: 'hidden' },
  barFill: { height: 14, borderRadius: 7 },
  barValue: { width: 92, fontSize: 12, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
