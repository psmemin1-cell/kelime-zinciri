import { memo, useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Mark } from '../game/types';
import { TIMING } from '../store/useGameStore';
import { useColors } from '../theme/useColors';

export const MARK_LABEL: Record<Mark, string> = {
  green: 'doğru yerde',
  yellow: 'kelimede var başka yerde',
  gray: 'yok',
};

/** Renk tek başına bilgi taşımasın: tam isabet dolu üçgen, yer değiştirmiş harf içi boş üçgen. */
export const MARK_GLYPH: Record<Mark, string> = { green: '▲', yellow: '△', gray: '' };

type Props = {
  letter: string;
  mark?: Mark;
  size: number;
  /** Bu kutu çevrilerek mi açılsın (yeni gönderilen satır)? */
  flip?: boolean;
  flipDelay?: number;
  /** Kutlama zıplaması. */
  bounce?: boolean;
  bounceDelay?: number;
  /** Süresi dolmuş boş satır. */
  timedOut?: boolean;
  /** Kaçırılan kelimede doğru harfi vurgula. */
  highlight?: boolean;
};

function TileImpl({ letter, mark, size, flip, flipDelay = 0, bounce, bounceDelay = 0, timedOut, highlight }: Props) {
  const c = useColors();
  const revealed = mark !== undefined;
  const p = useSharedValue(revealed && !flip ? 1 : 0);
  const pop = useSharedValue(1);
  const lift = useSharedValue(0);

  useEffect(() => {
    if (revealed && flip) {
      p.value = 0;
      p.value = withDelay(flipDelay, withTiming(1, { duration: TIMING.flipDuration }));
    } else if (revealed) {
      p.value = 1;
    } else {
      p.value = 0;
    }
  }, [revealed, flip, flipDelay, p]);

  useEffect(() => {
    if (!revealed && letter) {
      pop.value = withSequence(withTiming(1.1, { duration: 60 }), withSpring(1, { damping: 12, stiffness: 300 }));
    }
  }, [letter, revealed, pop]);

  useEffect(() => {
    if (bounce) {
      lift.value = withDelay(
        bounceDelay,
        withSequence(withTiming(-size * 0.28, { duration: 140 }), withSpring(0, { damping: 9, stiffness: 260 })),
      );
    }
  }, [bounce, bounceDelay, lift, size]);

  const outer = useAnimatedStyle(() => {
    const deg = p.value < 0.5 ? p.value * 180 : (p.value - 1) * 180;
    return {
      transform: [{ perspective: 600 }, { translateY: lift.value }, { scale: pop.value }, { rotateX: `${deg}deg` }],
    };
  });
  const front = useAnimatedStyle(() => ({ opacity: p.value < 0.5 ? 1 : 0 }));
  const back = useAnimatedStyle(() => ({ opacity: p.value < 0.5 ? 0 : 1 }));

  const fontSize = Math.round(size * 0.5);
  const radius = Math.max(4, Math.round(size * 0.12));
  const markColors = mark ? c.mark[mark] : null;

  const label = timedOut
    ? 'Boş kutu, süre doldu'
    : mark
      ? `${letter}, ${MARK_LABEL[mark]}`
      : letter
        ? letter
        : 'Boş kutu';

  return (
    <Animated.View
      accessible
      accessibilityLabel={label}
      style={[{ width: size, height: size }, outer]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.face,
          {
            borderRadius: radius,
            backgroundColor: c.tileEmpty,
            borderColor: letter ? c.borderStrong : c.border,
            borderWidth: highlight ? 3 : 2,
          },
          highlight && { borderColor: c.accent },
          front,
        ]}
      >
        <Text style={[styles.letter, { fontSize, color: c.tileInk }]} allowFontScaling={false}>
          {letter}
        </Text>
      </Animated.View>
      {markColors && (
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.face, { borderRadius: radius, backgroundColor: markColors.bg }, back]}
        >
          <Text style={[styles.letter, { fontSize, color: markColors.ink }]} allowFontScaling={false}>
            {timedOut ? '' : letter}
          </Text>
          {mark && MARK_GLYPH[mark] ? (
            <Text
              style={[styles.glyph, { color: markColors.ink, fontSize: Math.max(8, Math.round(size * 0.2)) }]}
              allowFontScaling={false}
              importantForAccessibility="no"
            >
              {MARK_GLYPH[mark]}
            </Text>
          ) : null}
        </Animated.View>
      )}
    </Animated.View>
  );
}

export const Tile = memo(TileImpl);

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontWeight: '800', includeFontPadding: false, textAlignVertical: 'center' },
  glyph: { position: 'absolute', top: 2, right: 4, fontWeight: '700', includeFontPadding: false },
});
