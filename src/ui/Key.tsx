import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Mark } from '../game/types';
import { useColors } from '../theme/useColors';
import { MARK_GLYPH, MARK_LABEL } from './Tile';

type Props = {
  label: string;
  value: string;
  width: number;
  height: number;
  mark?: Mark;
  onPress: (value: string) => void;
  accessibilityLabel?: string;
  disabled?: boolean;
};

/** Dokunma alanı hücrenin tamamıdır (boşluksuz); görsel kutu içte, biraz daha küçük çizilir. */
function KeyImpl({ label, value, width, height, mark, onPress, accessibilityLabel, disabled }: Props) {
  const c = useColors();
  const wide = value === 'ENTER' || value === 'BACK';
  const absent = mark === 'gray';
  const bg =
    value === 'ENTER' ? c.accent : absent ? c.keyAbsent : mark ? c.mark[mark].bg : c.key;
  const ink =
    value === 'ENTER' ? c.onAccent : absent ? c.keyAbsentInk : mark ? c.mark[mark].ink : c.keyInk;
  const raised = !absent;
  const fontSize = wide ? 20 : Math.min(20, Math.max(14, Math.round(width * 0.5)));
  return (
    <Pressable
      onPress={() => onPress(value)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (mark ? `${label}, ${MARK_LABEL[mark]}` : label)}
      style={{ width, height, padding: 2.5 }}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.box,
            { backgroundColor: bg, opacity: pressed ? 0.7 : disabled ? 0.5 : 1 },
            raised && { borderBottomWidth: 2, borderBottomColor: c.keyEdge },
            absent && { borderWidth: 1, borderColor: c.border, borderStyle: 'dashed' },
          ]}
        >
          <Text
            style={[styles.text, { color: ink, fontSize }, absent && styles.absentText]}
            allowFontScaling={false}
          >
            {label}
          </Text>
          {mark && MARK_GLYPH[mark] ? (
            <Text style={[styles.glyph, { color: ink }]} allowFontScaling={false} importantForAccessibility="no">
              {MARK_GLYPH[mark]}
            </Text>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

export const Key = memo(KeyImpl);

const styles = StyleSheet.create({
  box: { flex: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '700', includeFontPadding: false },
  absentText: { fontWeight: '500', textDecorationLine: 'line-through' },
  glyph: { position: 'absolute', top: 1, right: 2, fontSize: 7, fontWeight: '700' },
});
