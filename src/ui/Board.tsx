import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { maxGuesses } from '../game/engine';
import type { WordState } from '../game/types';
import { letters } from '../words/normalize';
import type { Phase } from '../store/useGameStore';
import { TIMING } from '../store/useGameStore';
import { Tile } from './Tile';

export const BOARD_GAP = 6;

/** Kutu boyutu: (genişlik − kenar boşluk) / harf sayısı; yükseklik de sığmalı. */
export function tileSize(width: number, height: number, len: number): number {
  const rows = maxGuesses(len as 4 | 5 | 6);
  const byW = (width - (len - 1) * BOARD_GAP) / len;
  const byH = (height - (rows - 1) * BOARD_GAP) / rows;
  return Math.max(24, Math.floor(Math.min(byW, byH, 68)));
}

type Props = {
  word: WordState;
  input: string[];
  phase: Phase;
  revealRow: number | null;
  shakeId: number;
  width: number;
  height: number;
};

function Row({ children, shake }: { children: React.ReactNode; shake?: number }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (!shake) return;
    const d = 45;
    x.value = withSequence(
      withTiming(-10, { duration: d }),
      withTiming(10, { duration: d }),
      withTiming(-8, { duration: d }),
      withTiming(8, { duration: d }),
      withTiming(-4, { duration: d }),
      withTiming(0, { duration: d }),
    );
  }, [shake, x]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[styles.row, st]}>{children}</Animated.View>;
}

export function Board({ word, input, phase, revealRow, shakeId, width, height }: Props) {
  const len = word.length;
  const rows = maxGuesses(len);
  const size = tileSize(width, height, len);
  const solvedRow = word.status === 'solved' ? word.guesses.length - 1 : -1;

  return (
    <View style={[styles.board, { gap: BOARD_GAP }]} accessibilityLabel={`${len} harfli tahta, ${rows} tahmin hakkı`}>
      {Array.from({ length: rows }, (_, r) => {
        const submitted = r < word.guesses.length;
        const isInputRow = !submitted && r === word.guesses.length && word.status === 'pending';
        const guess = submitted ? letters(word.guesses[r]) : isInputRow ? input : [];
        const flipping = submitted && r === revealRow && phase === 'revealing';
        const timedOut = submitted && word.guesses[r] === '';
        return (
          <Row key={r} shake={isInputRow ? shakeId : undefined}>
            {Array.from({ length: len }, (_, i) => (
              <View key={i} style={{ marginLeft: i === 0 ? 0 : BOARD_GAP }}>
                <Tile
                  letter={guess[i] ?? ''}
                  mark={submitted ? word.marks[r][i] : undefined}
                  size={size}
                  flip={flipping}
                  flipDelay={timedOut ? 0 : i * TIMING.flipStagger}
                  bounce={phase === 'celebrate' && r === solvedRow}
                  bounceDelay={i * 80}
                  timedOut={timedOut}
                />
              </View>
            ))}
          </Row>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
});
