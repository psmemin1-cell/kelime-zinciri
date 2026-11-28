/**
 * Oyun durumu: günlük/serbest tur, giriş satırı, animasyon fazları, süre ve istatistik.
 * Saf kurallar src/game/* içinde; burası akışı ve kalıcılığı yönetir.
 */
import Constants from 'expo-constants';
import { create } from 'zustand';

import { dailyWords, localDate, pickWords, randomSeed } from '../game/dailySeed';
import {
  advance,
  createRun,
  currentWord,
  isRunFinished,
  submitGuess,
  timeoutGuess,
} from '../game/engine';
import { applyFinishedRun, emptyStats, type Stats } from '../game/stats';
import {
  createTimer,
  elapsedMs,
  isExpired,
  pauseTimer,
  remainingMs,
  resumeTimer,
  secondsPerGuess,
  type TimerState,
} from '../game/timer';
import type { Mode, Pools, Run, RunKind } from '../game/types';
import { deviceIO } from '../words/io';
import { fetchDailyWords, WordlistManager, type CheckResult } from '../words/loader';
import {
  clearFreeRun,
  initStorage,
  loadDailyRun,
  loadFreeRun,
  loadStats,
  resetAllData,
  saveRun,
  saveStats,
} from './persist';
import { useSettingsStore } from './useSettingsStore';

const EMBEDDED_ANSWERS = require('../../assets/words/answers.json') as Pools;
const EMBEDDED_ALLOWED = require('../../assets/words/allowed.json') as Pools;
const EMBEDDED_VERSION = require('../../assets/words/version.json') as { version: number; updatedAt: string };

const extra = (Constants.expoConfig?.extra ?? {}) as { dailyBaseUrl?: string; wordlistVersionUrl?: string };
export const ONLINE = {
  dailyBaseUrl: extra.dailyBaseUrl ?? '',
  wordlistVersionUrl: extra.wordlistVersionUrl ?? '',
};

const wordlist = new WordlistManager(
  deviceIO,
  { ...EMBEDDED_VERSION, answers: EMBEDDED_ANSWERS, allowed: EMBEDDED_ALLOWED },
  ONLINE.wordlistVersionUrl,
);

/** Animasyon süreleri (ms). UI bileşenleri de bunları kullanır. */
export const TIMING = {
  flipStagger: 140,
  flipDuration: 320,
  celebrate: 900,
  missedReveal: 2000,
  toast: 1600,
};
export const revealMs = (len: number) => (len - 1) * TIMING.flipStagger + TIMING.flipDuration + 60;

export type Phase = 'idle' | 'input' | 'revealing' | 'celebrate' | 'missed' | 'finished';

type Toast = { id: number; text: string };

export type WordlistInfo = { version: number; updatedAt: string; pending: boolean; online: boolean };

type GameStore = {
  ready: boolean;
  today: string;
  daily: Run | null;
  free: Run | null;
  activeKind: RunKind | null;
  phase: Phase;
  input: string[];
  toast: Toast | null;
  shakeId: number;
  /** Çevrilmekte olan satırın indeksi. */
  revealRow: number | null;
  timer: TimerState | null;
  stats: Stats;
  wordlistInfo: WordlistInfo;

  init: () => Promise<void>;
  refreshToday: () => Promise<void>;
  startDaily: () => Promise<void>;
  startFree: (fresh: boolean) => Promise<void>;
  typeLetter: (l: string) => void;
  backspace: () => void;
  submit: () => void;
  tick: (now: number) => void;
  pause: () => void;
  resume: () => void;
  checkWordlist: (force: boolean) => Promise<CheckResult>;
  resetAll: () => Promise<void>;
  hasActiveRun: () => boolean;
};

let toastSeq = 0;
let phaseTimer: ReturnType<typeof setTimeout> | null = null;
const clearPhaseTimer = () => {
  if (phaseTimer) clearTimeout(phaseTimer);
  phaseTimer = null;
};
const later = (ms: number, fn: () => void) => {
  clearPhaseTimer();
  phaseTimer = setTimeout(() => {
    phaseTimer = null;
    fn();
  }, ms);
};

const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

function infoOf(): WordlistInfo {
  return {
    version: wordlist.active.version,
    updatedAt: wordlist.active.updatedAt,
    pending: wordlist.hasPending,
    online: wordlist.onlineEnabled,
  };
}

export const useGameStore = create<GameStore>()((set, get) => {
  const activeRun = (): Run | null => {
    const s = get();
    return s.activeKind === 'daily' ? s.daily : s.activeKind === 'free' ? s.free : null;
  };

  const putRun = (run: Run) => {
    if (run.kind === 'daily') set({ daily: run });
    else set({ free: run });
    void saveRun(run); // her değişiklikten hemen sonra yaz
  };

  const showToast = (text: string) => {
    const id = ++toastSeq;
    set({ toast: { id, text } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, TIMING.toast);
  };

  const newTimer = (run: Run): TimerState | null => {
    const word = currentWord(run);
    if (!word) return null;
    const secs = secondsPerGuess(run.mode, word.length);
    if (secs === null) return null;
    return createTimer(secs * 1000, Date.now(), run.guessElapsedMs ?? 0);
  };

  const enterInput = (run: Run) => {
    set({ phase: 'input', input: [], revealRow: null, timer: newTimer(run) });
  };

  const finishRun = async (run: Run) => {
    const stats = applyFinishedRun(get().stats, run);
    set({ stats, phase: 'finished', timer: null, input: [] });
    await saveStats(stats);
    if (await wordlist.applyPendingIfIdle(get().hasActiveRun())) set({ wordlistInfo: infoOf() });
  };

  const advanceWord = () => {
    const run = activeRun();
    if (!run) return;
    const next = advance(run, Date.now());
    putRun(next);
    if (isRunFinished(next)) void finishRun(next);
    else enterInput(next);
  };

  /** Kaydedilmiş bir turu ekrana getirir; kelimesi bitmiş ama ilerlememiş tur (uygulama öldürüldüyse) ilerletilir. */
  const activate = (run: Run) => {
    clearPhaseTimer();
    set({ activeKind: run.kind, input: [], revealRow: null, toast: null });
    if (isRunFinished(run)) {
      set({ phase: 'finished', timer: null });
      return;
    }
    const w = currentWord(run);
    if (w && w.status !== 'pending') {
      const next = advance(run, Date.now());
      putRun(next);
      if (isRunFinished(next)) {
        void finishRun(next);
        return;
      }
      enterInput(next);
      return;
    }
    enterInput(run);
  };

  const afterAccepted = (run: Run, outcome: 'continue' | 'solved' | 'missed', row: number) => {
    const len = currentWord(run)!.length;
    set({ phase: 'revealing', revealRow: row, input: [], timer: null });
    later(revealMs(len), () => {
      if (outcome === 'continue') {
        enterInput(activeRun()!);
      } else if (outcome === 'solved') {
        set({ phase: 'celebrate' });
        later(TIMING.celebrate, advanceWord);
      } else {
        set({ phase: 'missed' });
        later(TIMING.missedReveal, advanceWord);
      }
    });
  };

  return {
    ready: false,
    today: localDate(),
    daily: null,
    free: null,
    activeKind: null,
    phase: 'idle',
    input: [],
    toast: null,
    shakeId: 0,
    revealRow: null,
    timer: null,
    stats: emptyStats(),
    wordlistInfo: infoOf(),

    hasActiveRun() {
      const { daily, free } = get();
      return (!!daily && !isRunFinished(daily)) || (!!free && !isRunFinished(free));
    },

    async init() {
      const today = localDate();
      await initStorage(today);
      const [stats, daily, free] = await Promise.all([loadStats(), loadDailyRun(today), loadFreeRun()]);
      set({ today, stats, daily, free });
      await wordlist.init(get().hasActiveRun());
      set({ ready: true, wordlistInfo: infoOf() });
      // Günde en fazla bir kez, sessizce.
      void wordlist
        .checkForUpdate({ hasActiveRun: get().hasActiveRun() })
        .then(() => set({ wordlistInfo: infoOf() }))
        .catch(() => undefined);
    },

    async refreshToday() {
      const today = localDate();
      if (today === get().today) return;
      set({ today });
      const { activeKind, phase } = get();
      const playingDaily = activeKind === 'daily' && phase !== 'finished' && phase !== 'idle';
      if (!playingDaily) set({ daily: await loadDailyRun(today) });
    },

    async startDaily() {
      const today = localDate();
      set({ today });
      let run = get().daily?.date === today ? get().daily : await loadDailyRun(today);
      if (!run) {
        // Bir kez seçilir ve kayda çivilenir; aynı gün bir daha ne indirilir ne yeniden hesaplanır.
        const remote = await fetchDailyWords(deviceIO, ONLINE.dailyBaseUrl, today);
        const answers = remote?.words ?? dailyWords(wordlist.answers, today);
        const mode: Mode = useSettingsStore.getState().mode;
        run = createRun({
          id: `daily-${today}`,
          kind: 'daily',
          date: today,
          mode,
          listVersion: remote?.listVersion ?? wordlist.active.version,
          answers,
          now: Date.now(),
        });
        await saveRun(run);
      }
      set({ daily: run });
      activate(run);
    },

    async startFree(fresh) {
      let run = fresh ? null : get().free ?? (await loadFreeRun());
      if (run && isRunFinished(run) && !fresh) run = null;
      if (!run) {
        await clearFreeRun();
        if (await wordlist.applyPendingIfIdle(!!get().daily && !isRunFinished(get().daily!))) {
          set({ wordlistInfo: infoOf() });
        }
        run = createRun({
          id: `free-${uuid()}`,
          kind: 'free',
          date: localDate(),
          mode: useSettingsStore.getState().mode,
          listVersion: wordlist.active.version,
          answers: pickWords(wordlist.answers, randomSeed()),
          now: Date.now(),
        });
        await saveRun(run);
      }
      set({ free: run });
      activate(run);
    },

    typeLetter(l) {
      const { phase, input } = get();
      const word = activeRun() && currentWord(activeRun()!);
      if (phase !== 'input' || !word || input.length >= word.length) return;
      set({ input: [...input, l] });
    },

    backspace() {
      if (get().phase !== 'input') return;
      set({ input: get().input.slice(0, -1) });
    },

    submit() {
      const run = activeRun();
      const { phase, input, timer } = get();
      if (!run || phase !== 'input') return;
      const word = currentWord(run);
      if (!word) return;
      const guess = input.join('');
      const secondsLeft = timer ? remainingMs(timer, Date.now()) / 1000 : undefined;
      const r = submitGuess(run, guess, (w) => wordlist.isAllowed(w, word.length), secondsLeft);
      if (r.kind === 'incomplete') {
        set({ shakeId: get().shakeId + 1 });
        showToast('Eksik harf');
        return;
      }
      if (r.kind === 'not-in-list') {
        set({ shakeId: get().shakeId + 1 });
        showToast('Kelime listede yok');
        return;
      }
      if (r.kind !== 'accepted') return;
      putRun(r.run);
      afterAccepted(r.run, r.outcome, word.guesses.length);
    },

    tick(now) {
      const { timer, phase } = get();
      if (!timer || phase !== 'input' || timer.runningSince === null) return;
      if (!isExpired(timer, now)) return;
      const run = activeRun();
      if (!run) return;
      const t = timeoutGuess(run);
      if (!t) return;
      const row = currentWord(run)!.guesses.length;
      putRun(t.run);
      showToast('Süre doldu');
      set({ phase: 'revealing', revealRow: row, input: [], timer: null });
      later(revealMs(1), () => {
        if (t.outcome === 'missed') {
          set({ phase: 'missed' });
          later(TIMING.missedReveal, advanceWord);
        } else {
          enterInput(activeRun()!);
        }
      });
    },

    pause() {
      const { timer } = get();
      const run = activeRun();
      if (!timer || !run || timer.runningSince === null) return;
      const now = Date.now();
      const paused = pauseTimer(timer, now);
      set({ timer: paused });
      putRun({ ...run, guessElapsedMs: elapsedMs(paused, now) });
    },

    resume() {
      const { timer } = get();
      if (!timer || timer.runningSince !== null) return;
      set({ timer: resumeTimer(timer, Date.now()) });
    },

    async checkWordlist(force) {
      const r = await wordlist.checkForUpdate({ force, hasActiveRun: get().hasActiveRun() });
      set({ wordlistInfo: infoOf() });
      return r;
    },

    async resetAll() {
      clearPhaseTimer();
      await resetAllData();
      useSettingsStore.getState().reset();
      set({ daily: null, free: null, activeKind: null, phase: 'idle', input: [], timer: null, stats: emptyStats() });
    },
  };
});

/** Seçili turdaki görünür kelime ve meta (bileşenler için). */
export function useActiveRun(): Run | null {
  return useGameStore((s) => (s.activeKind === 'daily' ? s.daily : s.activeKind === 'free' ? s.free : null));
}
