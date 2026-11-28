import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { displayDate } from '../src/game/dailySeed';
import { MODE_LABEL, secondsPerGuess } from '../src/game/timer';
import type { Mode } from '../src/game/types';
import { useGameStore } from '../src/store/useGameStore';
import { useSettingsStore, type ThemePref } from '../src/store/useSettingsStore';
import { useColors } from '../src/theme/useColors';
import { Button } from '../src/ui/Button';

const MODES: Mode[] = ['untimed', 'relaxed', 'hard'];
const THEMES: { value: ThemePref; label: string }[] = [
  { value: 'system', label: 'Sistemi izle' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
];

const modeHint = (m: Mode) =>
  m === 'untimed' ? 'Sayaç yok' : `Tahmin başına ${[4, 5, 6].map((l) => secondsPerGuess(m, l as 4)).join(' / ')} sn (4/5/6 harf)`;

const CHECK_TEXT: Record<string, string> = {
  disabled: 'Çevrim içi güncelleme kapalı.',
  'too-soon': 'Bugün zaten kontrol edildi.',
  offline: 'İnternete ulaşılamadı.',
  'up-to-date': 'Kelime listesi güncel.',
  rejected: 'İndirilen liste doğrulanamadı; mevcut liste korundu.',
  updated: 'Yeni kelime listesi yüklendi.',
  pending: 'Yeni liste indirildi; devam eden tur bitince uygulanacak.',
};

type Colors = ReturnType<typeof useColors>;

function Row({ c, title, sub, right }: { c: Colors; title: string; sub?: string; right: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: c.ink }]}>{title}</Text>
        {sub ? <Text style={[styles.rowSub, { color: c.inkMuted }]}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

function Choice<T extends string>({
  c,
  value,
  selected,
  label,
  sub,
  onPress,
  disabled,
}: {
  c: Colors;
  value: T;
  selected: boolean;
  label: string;
  sub?: string;
  onPress: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={() => onPress(value)}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: !!disabled }}
      style={[styles.choice, { borderColor: selected ? c.accent : c.border, opacity: disabled ? 0.45 : 1 }]}
    >
      <View style={[styles.radio, { borderColor: selected ? c.accent : c.borderStrong }]}>
        {selected && <View style={[styles.radioDot, { backgroundColor: c.accent }]} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: c.ink }]}>{label}</Text>
        {sub ? <Text style={[styles.rowSub, { color: c.inkMuted }]}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const c = useColors();
  const s = useSettingsStore();
  const hasActiveRun = useGameStore((g) => g.hasActiveRun());
  const info = useGameStore((g) => g.wordlistInfo);
  const [checkMsg, setCheckMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const check = async () => {
    setChecking(true);
    const r = await useGameStore.getState().checkWordlist(true);
    setChecking(false);
    setCheckMsg(CHECK_TEXT[r] ?? null);
  };

  const reset = () => {
    const doReset = async () => {
      await useGameStore.getState().resetAll();
      router.replace('/');
    };
    if (Platform.OS === 'web') {
      void doReset();
      return;
    }
    Alert.alert('Verileri sıfırla', 'Tüm turlar, istatistikler ve ayarlar silinecek. Emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sıfırla', style: 'destructive', onPress: () => void doReset() },
    ]);
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.wrap}>
      <Text style={[styles.section, { color: c.ink }]}>Zorluk</Text>
      {hasActiveRun && (
        <Text style={[styles.note, { color: c.inkMuted }]}>
          Devam eden bir tur var. Zorluk, tur bitince değiştirilebilir.
        </Text>
      )}
      {MODES.map((m) => (
        <Choice
          c={c}
          key={m}
          value={m}
          selected={s.mode === m}
          label={MODE_LABEL[m]}
          sub={modeHint(m)}
          onPress={(v) => s.update({ mode: v })}
          disabled={hasActiveRun}
        />
      ))}

      <Text style={[styles.section, { color: c.ink }]}>Görünüm ve his</Text>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Row
          c={c}
          title="Renk körlüğü modu"
          sub="Yeşil → mavi, sarı → turuncu. Köşe işaretleri her modda görünür."
          right={
            <Switch
              value={s.colorBlind}
              onValueChange={(v) => s.update({ colorBlind: v })}
              accessibilityLabel="Renk körlüğü modu"
              trackColor={{ true: c.accent, false: c.border }}
            />
          }
        />
        <Row
          c={c}
          title="Titreşim"
          sub="Tuşlarda ve süre bitmek üzereyken"
          right={
            <Switch
              value={s.haptics}
              onValueChange={(v) => s.update({ haptics: v })}
              accessibilityLabel="Titreşim"
              trackColor={{ true: c.accent, false: c.border }}
            />
          }
        />
      </View>
      <View style={styles.themeRow}>
        {THEMES.map((t) => (
          <Pressable
            key={t.value}
            onPress={() => s.update({ theme: t.value })}
            accessibilityRole="radio"
            accessibilityState={{ selected: s.theme === t.value }}
            style={[
              styles.themeBtn,
              { borderColor: s.theme === t.value ? c.accent : c.border, backgroundColor: c.surface },
            ]}
          >
            <Text style={[styles.themeText, { color: c.ink }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.section, { color: c.ink }]}>Kelime listesi</Text>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Row
          c={c}
          title={`Kelime listesi: sürüm ${info.version} · ${displayDate(info.updatedAt)}`}
          sub={
            info.pending
              ? 'Yeni sürüm indirildi, devam eden tur bitince uygulanacak.'
              : info.online
                ? 'Günde en fazla bir kez otomatik kontrol edilir.'
                : 'Çevrim içi güncelleme kapalı; gömülü liste kullanılıyor.'
          }
          right={null}
        />
        <Button
          title={checking ? 'Kontrol ediliyor…' : 'Şimdi kontrol et'}
          onPress={check}
          disabled={checking || !info.online}
        />
        {checkMsg && <Text style={[styles.note, { color: c.inkMuted }]}>{checkMsg}</Text>}
      </View>

      <Text style={[styles.section, { color: c.ink }]}>Diğer</Text>
      <Button title="Lisanslar" onPress={() => router.push('/licenses')} />
      <Button title="Verileri sıfırla" variant="danger" onPress={reset} />
      <Text style={[styles.footer, { color: c.inkMuted }]}>
        Kelime Zinciri 1.0.0 · Reklam, analitik ve hesap yoktur. İnternet yalnızca isteğe bağlı liste
        güncellemesi ve “Anlamını gör” için kullanılır.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 48 },
  section: { fontSize: 16, fontWeight: '800', marginTop: 12 },
  note: { fontSize: 13, lineHeight: 18 },
  card: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  rowSub: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 14, padding: 12, minHeight: 56 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  themeRow: { flexDirection: 'row', gap: 8 },
  themeBtn: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  themeText: { fontSize: 14, fontWeight: '700' },
  footer: { fontSize: 12, lineHeight: 17, marginTop: 16, textAlign: 'center' },
});
