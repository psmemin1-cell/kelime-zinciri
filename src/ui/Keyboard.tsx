import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Mark } from '../game/types';
import { haptic } from './haptics';
import { Key } from './Key';

/**
 * Türkçe Q düzeni, q/w/x çıkarılmış: 10 + 11 + 8 harf = 29.
 * ↵ satırın sol ucunda, ⌫ sağ ucunda: yanlışlıkla birbirine basılmasın diye ayrı.
 */
export const KEY_ROWS: readonly (readonly string[])[] = [
  ['E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'],
  ['ENTER', 'Z', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç', 'BACK'],
];

/** En geniş satır 11 birim; ⌫ ve ↵ 1,5 birim. */
const UNITS = 11;
export const KEY_HEIGHT = 54;
export const KEYBOARD_PADDING = 4;

type Props = {
  width: number;
  marks: Record<string, Mark>;
  onLetter: (l: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
  disabled?: boolean;
};

export function Keyboard({ width, marks, onLetter, onBackspace, onEnter, disabled }: Props) {
  const unit = Math.floor(((width - KEYBOARD_PADDING * 2) / UNITS) * 100) / 100;
  const press = useCallback(
    (v: string) => {
      haptic.key();
      if (v === 'BACK') onBackspace();
      else if (v === 'ENTER') onEnter();
      else onLetter(v);
    },
    [onBackspace, onEnter, onLetter],
  );

  return (
    <View style={[styles.wrap, { paddingHorizontal: KEYBOARD_PADDING }]} accessibilityLabel="Klavye">
      {KEY_ROWS.map((row, ri) => (
        <View key={ri} style={styles.row}>
          {row.map((k) => {
            const wide = k === 'BACK' || k === 'ENTER';
            return (
              <Key
                key={k}
                value={k}
                label={k === 'BACK' ? '⌫' : k === 'ENTER' ? '↵' : k}
                accessibilityLabel={k === 'BACK' ? 'Sil' : k === 'ENTER' ? 'Gönder' : undefined}
                width={wide ? unit * 1.5 : unit}
                height={KEY_HEIGHT}
                mark={wide ? undefined : marks[k]}
                onPress={press}
                disabled={disabled}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'center' },
});
