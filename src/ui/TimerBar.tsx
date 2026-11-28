import { StyleSheet, Text, View } from 'react-native';

import { TIMER_WARN_SECONDS } from '../game/timer';
import { useColors } from '../theme/useColors';

type Props = { remainingMs: number; totalMs: number; paused?: boolean };

/** İncecik süre çubuğu; son 10 saniyede kırmızı. Değer Date.now() hesabından gelir. */
export function TimerBar({ remainingMs, totalMs, paused }: Props) {
  const c = useColors();
  const secs = Math.ceil(remainingMs / 1000);
  const warn = secs <= TIMER_WARN_SECONDS;
  const frac = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Kalan süre ${secs} saniye${paused ? ', duraklatıldı' : ''}`}
    >
      <View style={[styles.track, { backgroundColor: c.timerTrack }]}>
        <View
          style={[styles.fill, { width: `${frac * 100}%`, backgroundColor: warn ? c.timerWarn : c.timerFill }]}
        />
      </View>
      <Text style={[styles.secs, { color: warn ? c.timerWarn : c.inkMuted }]} allowFontScaling={false}>
        {secs} sn
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 18 },
  track: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
  secs: { width: 44, textAlign: 'right', fontSize: 12, fontVariant: ['tabular-nums'], fontWeight: '600' },
});
