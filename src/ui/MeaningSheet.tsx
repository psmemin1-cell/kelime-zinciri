import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../theme/useColors';
import { getMeaning, MEANING_SOURCE, type Meaning } from '../words/meaning';

export function MeaningSheet({ word, onClose }: { word: string | null; onClose: () => void }) {
  const c = useColors();
  const [result, setResult] = useState<{ word: string; m: Meaning | null } | null>(null);

  useEffect(() => {
    if (!word) return;
    let alive = true;
    getMeaning(word).then((m) => alive && setResult({ word, m }));
    return () => {
      alive = false;
    };
  }, [word]);

  const state = word ? { m: result?.word === word ? result.m : null, loading: result?.word !== word } : null;

  return (
    <Modal visible={!!word} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: c.overlay }]} onPress={onClose} accessibilityLabel="Kapat">
        <Pressable style={[styles.card, { backgroundColor: c.surface }]} onPress={() => undefined}>
          <Text style={[styles.word, { color: c.ink }]} accessibilityRole="header">
            {word}
          </Text>
          <ScrollView style={styles.body}>
            {state?.loading && <ActivityIndicator color={c.accent} style={{ marginVertical: 16 }} />}
            {state && !state.loading && !state.m && (
              <Text style={[styles.sense, { color: c.inkMuted }]}>Anlam alınamadı. İnternet bağlantınızı kontrol edin.</Text>
            )}
            {state?.m && !state.m.found && (
              <Text style={[styles.sense, { color: c.inkMuted }]}>Sözlükte bu kelime için madde bulunamadı.</Text>
            )}
            {state?.m?.senses.map((s, i) => (
              <View key={i} style={styles.senseRow}>
                <Text style={[styles.num, { color: c.inkMuted }]}>{i + 1}.</Text>
                <Text style={[styles.sense, { color: c.ink }]}>
                  {s.tag ? <Text style={{ color: c.inkMuted, fontStyle: 'italic' }}>{s.tag} · </Text> : null}
                  {s.text}
                </Text>
              </View>
            ))}
          </ScrollView>
          <Text style={[styles.source, { color: c.inkMuted }]}>{MEANING_SOURCE}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" style={[styles.close, { borderColor: c.border }]}>
            <Text style={[styles.closeText, { color: c.ink }]}>Kapat</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { borderRadius: 18, padding: 20, maxHeight: '80%' },
  word: { fontSize: 24, fontWeight: '800', letterSpacing: 2, marginBottom: 8 },
  body: { flexGrow: 0 },
  senseRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  num: { fontSize: 15, width: 20 },
  sense: { fontSize: 15, lineHeight: 21, flex: 1 },
  source: { fontSize: 12, marginTop: 10 },
  close: { marginTop: 14, minHeight: 44, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 16, fontWeight: '700' },
});
