import { StyleSheet, Text, View } from 'react-native';

import type { WordState } from '../game/types';
import { useColors } from '../theme/useColors';

/**
 * Oyunun imza öğesi: 9 halkalı zincir. Her halka bir kelime; bulunan halka dolu ve ✓,
 * kaçırılan halka gri ve ✕, sıradaki halka vurgulu çerçeveli.
 */
export function Chain({ words, current, size = 'md' }: { words: WordState[]; current: number; size?: 'sm' | 'md' }) {
  const c = useColors();
  const w = size === 'sm' ? 22 : 28;
  const h = size === 'sm' ? 14 : 18;
  const solved = words.filter((x) => x.status === 'solved').length;
  const missed = words.filter((x) => x.status === 'missed').length;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`Zincir: ${solved} kelime bulundu, ${missed} kaçırıldı, ${words.length - solved - missed} kaldı`}
    >
      {words.map((word, i) => {
        const isCur = i === current && word.status === 'pending';
        const bg =
          word.status === 'solved' ? c.mark.green.bg : word.status === 'missed' ? c.mark.gray.bg : 'transparent';
        const border =
          word.status === 'solved' ? c.mark.green.bg : word.status === 'missed' ? c.mark.gray.bg : isCur ? c.accent : c.chainIdle;
        const ink = word.status === 'solved' ? c.mark.green.ink : c.mark.gray.ink;
        return (
          <View key={i} style={styles.row}>
            {i > 0 && (
              <View
                style={[
                  styles.link,
                  { width: size === 'sm' ? 4 : 6, backgroundColor: i <= current ? c.borderStrong : c.chainIdle },
                ]}
              />
            )}
            <View
              style={[
                styles.ring,
                { width: w, height: h, borderRadius: h / 2, backgroundColor: bg, borderColor: border, borderWidth: isCur ? 2.5 : 2 },
              ]}
            >
              {word.status !== 'pending' && (
                <Text style={[styles.mark, { color: ink, fontSize: h * 0.62 }]} allowFontScaling={false}>
                  {word.status === 'solved' ? '✓' : '✕'}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  link: { height: 2 },
  ring: { alignItems: 'center', justifyContent: 'center' },
  mark: { fontWeight: '800', includeFontPadding: false },
});
