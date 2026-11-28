import type { Len, Mode } from './types';

/** Tahmin başına süre tablosu (saniye). Süre her tahminde baştan başlar. */
export const TIMER_TABLE: Record<Mode, { base: number; perExtraLetter: number } | null> = {
  untimed: null,
  relaxed: { base: 30, perExtraLetter: 15 }, // 4h 30 · 5h 45 · 6h 60
  hard: { base: 20, perExtraLetter: 10 }, // 4h 20 · 5h 30 · 6h 40
};

/** Son bu kadar saniyede çubuk kırmızıya döner. */
export const TIMER_WARN_SECONDS = 10;
/** Son bu kadar saniyede her saniye hafif titreşim verilir. */
export const TIMER_HAPTIC_SECONDS = 5;

export const MODE_LABEL: Record<Mode, string> = {
  untimed: 'Süresiz',
  relaxed: 'Süreli (Rahat)',
  hard: 'Süreli (Zorlu)',
};

export function secondsPerGuess(mode: Mode, length: Len): number | null {
  const t = TIMER_TABLE[mode];
  if (!t) return null;
  return t.base + (length - 4) * t.perExtraLetter;
}

/**
 * Duraklatılabilir sayaç durumu. setInterval saymaz; kalan süre her an
 * Date.now() damgalarından hesaplanır, böylece cihaz uyusa da kaymaz.
 */
export type TimerState = {
  totalMs: number;
  /** Duraklatılmadan önce biriken süre. */
  elapsedMs: number;
  /** Çalışıyorsa son başlatma damgası, duraklatılmışsa null. */
  runningSince: number | null;
};

export function createTimer(totalMs: number, now: number, alreadyElapsedMs = 0): TimerState {
  return { totalMs, elapsedMs: Math.min(totalMs, Math.max(0, alreadyElapsedMs)), runningSince: now };
}

export function elapsedMs(t: TimerState, now: number): number {
  const live = t.runningSince === null ? 0 : Math.max(0, now - t.runningSince);
  return Math.min(t.totalMs, t.elapsedMs + live);
}

export function remainingMs(t: TimerState, now: number): number {
  return Math.max(0, t.totalMs - elapsedMs(t, now));
}

export function isExpired(t: TimerState, now: number): boolean {
  return remainingMs(t, now) <= 0;
}

export function pauseTimer(t: TimerState, now: number): TimerState {
  if (t.runningSince === null) return t;
  return { ...t, elapsedMs: elapsedMs(t, now), runningSince: null };
}

export function resumeTimer(t: TimerState, now: number): TimerState {
  if (t.runningSince !== null) return t;
  return { ...t, runningSince: now };
}

/** Ekranda gösterilecek tam saniye (yukarı yuvarlanır: 0,2 sn kala "1"). */
export function remainingSeconds(t: TimerState, now: number): number {
  return Math.ceil(remainingMs(t, now) / 1000);
}
