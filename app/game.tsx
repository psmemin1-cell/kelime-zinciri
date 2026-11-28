import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeInRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { currentWord, keyboardMarks, ROUND_SIZE } from '../src/game/engine';
import { remainingMs, TIMER_HAPTIC_SECONDS } from '../src/game/timer';
import { useActiveRun, useGameStore } from '../src/store/useGameStore';
import { useColors } from '../src/theme/useColors';
import { Board } from '../src/ui/Board';
import { haptic } from '../src/ui/haptics';
import { Keyboard } from '../src/ui/Keyboard';
import { ResultSheet } from '../src/ui/ResultSheet';
import { RoundHeader } from '../src/ui/RoundHeader';
import { TimerBar } from '../src/ui/TimerBar';
import { Toast } from '../src/ui/Toast';

const BOARD_SIDE_GUTTER = 16;

export default function GameScreen() {
  const c = useColors();
  const { kind, fresh } = useLocalSearchParams<{ kind?: string; fresh?: string }>();
  const { width } = useWindowDimensions();
  const ready = useGameStore((s) => s.ready);
  const run = useActiveRun();
  const activeKind = useGameStore((s) => s.activeKind);
  const phase = useGameStore((s) => s.phase);
  const input = useGameStore((s) => s.input);
  const toast = useGameStore((s) => s.toast);
  const shakeId = useGameStore((s) => s.shakeId);
  const revealRow = useGameStore((s) => s.revealRow);
  const timer = useGameStore((s) => s.timer);
  const { typeLetter, backspace, submit, tick } = useGameStore.getState();
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(0);
  const started = useRef(false);
  const lastHapticSec = useRef<number | null>(null);

  // Turu başlat / kaldığı yerden devam et
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const g = useGameStore.getState();
    if (kind === 'free') void g.startFree(fresh === '1');
    else void g.startDaily();
  }, [ready, kind, fresh]);

  // Ekrandan çıkınca süre durur, girince devam eder
  useEffect(() => {
    useGameStore.getState().resume();
    return () => useGameStore.getState().pause();
  }, []);

  // Sayaç: interval yalnızca yeniden çizim tetikler; değer Date.now() damgasından hesaplanır.
  const timerRunning = !!timer && timer.runningSince !== null;
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      tick(t);
    }, 100);
    return () => clearInterval(id);
  }, [timerRunning, tick]);

  const remaining = timer ? remainingMs(timer, now) : 0;
  const remSec = Math.ceil(remaining / 1000);
  useEffect(() => {
    if (!timerRunning) return;
    if (remSec <= TIMER_HAPTIC_SECONDS && remSec > 0 && lastHapticSec.current !== remSec) {
      lastHapticSec.current = remSec;
      haptic.tick();
    }
  }, [remSec, timerRunning]);

  useEffect(() => {
    if (shakeId) haptic.error();
  }, [shakeId]);
  useEffect(() => {
    if (phase === 'celebrate') haptic.success();
    if (phase === 'missed') haptic.warning();
  }, [phase]);

  const word = run ? currentWord(run) : undefined;
  const marks = useMemo(() => keyboardMarks(word), [word]);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (Math.abs(w - area.w) > 1 || Math.abs(h - area.h) > 1) setArea({ w, h });
  };

  const matchesKind = run && activeKind === (kind === 'free' ? 'free' : 'daily');
  if (!run || !matchesKind) {
    return <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} />;
  }

  const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (phase === 'finished' || run.currentIndex >= ROUND_SIZE) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]}>
        <ResultSheet
          run={run}
          onHome={goHome}
          onNewFree={run.kind === 'free' ? () => void useGameStore.getState().startFree(true) : undefined}
          onCopied={() => setCopied((n) => n + 1)}
        />
        {copied > 0 && <Toast id={copied} text="Sonuç panoya kopyalandı" />}
      </SafeAreaView>
    );
  }

  const shown = word ?? run.words[run.currentIndex];
  const message =
    phase === 'missed' ? (
      <Text style={[styles.msg, { color: c.ink }]} accessibilityLiveRegion="polite">
        Doğru cevap: <Text style={[styles.answer, { color: c.accent }]}>{shown.answer}</Text>
      </Text>
    ) : phase === 'celebrate' ? (
      <Animated.Text entering={FadeIn.duration(150)} style={[styles.msg, styles.celebrate, { color: c.ink }]}>
        {shown.guesses.length === 1 ? 'İlk seferde!' : shown.guesses.length === shown.length ? 'Son anda!' : 'Bildin!'}
        {'  '}+{shown.points}
      </Animated.Text>
    ) : null;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]}>
      <RoundHeader run={run} onBack={goHome} />
      {timer && <TimerBar remainingMs={remaining} totalMs={timer.totalMs} paused={!timerRunning} />}
      <View style={styles.boardArea} onLayout={onLayout}>
        {toast && <Toast id={toast.id} text={toast.text} />}
        {area.w > 0 && (
          <Animated.View key={run.currentIndex} entering={FadeInRight.duration(260)}>
            <Board
              word={shown}
              input={input}
              phase={phase}
              revealRow={revealRow}
              shakeId={shakeId}
              width={Math.min(area.w, width) - BOARD_SIDE_GUTTER * 2}
              height={area.h - 16}
            />
          </Animated.View>
        )}
      </View>
      <View style={styles.msgRow}>{message}</View>
      <Keyboard
        width={width}
        marks={marks}
        onLetter={typeLetter}
        onBackspace={backspace}
        onEnter={submit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  msgRow: { height: 30, alignItems: 'center', justifyContent: 'center' },
  msg: { fontSize: 16, fontWeight: '600' },
  answer: { fontWeight: '900', letterSpacing: 2 },
  celebrate: { fontSize: 18, fontWeight: '900' },
});
