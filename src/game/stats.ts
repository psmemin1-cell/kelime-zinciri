import { addDays } from './dailySeed';
import { solvedCount } from './engine';
import type { Len, Mode, Run, RunKind } from './types';

export type LengthStats = { played: number; solved: number };

export type ModeStats = {
  runsPlayed: number;
  wordsSolved: number;
  bestScore: number;
  currentStreak: number;
  maxStreak: number;
  lastDailyDate?: string;
  byLength: Record<Len, LengthStats>;
};

/** Günlük ve serbest ayrı; her biri mod başına ayrı (süreli/süresiz karışmaz). */
export type Stats = Record<RunKind, Record<Mode, ModeStats>>;

export const emptyModeStats = (): ModeStats => ({
  runsPlayed: 0,
  wordsSolved: 0,
  bestScore: 0,
  currentStreak: 0,
  maxStreak: 0,
  byLength: { 4: { played: 0, solved: 0 }, 5: { played: 0, solved: 0 }, 6: { played: 0, solved: 0 } },
});

export const emptyStats = (): Stats => ({
  daily: { untimed: emptyModeStats(), relaxed: emptyModeStats(), hard: emptyModeStats() },
  free: { untimed: emptyModeStats(), relaxed: emptyModeStats(), hard: emptyModeStats() },
});

/** Bitmiş bir turu istatistiğe işler. Streak yalnızca günlük turda değişir. */
export function applyFinishedRun(stats: Stats, run: Run): Stats {
  const prev = stats[run.kind][run.mode];
  const s: ModeStats = {
    ...prev,
    byLength: {
      4: { ...prev.byLength[4] },
      5: { ...prev.byLength[5] },
      6: { ...prev.byLength[6] },
    },
  };
  if (run.kind === 'daily' && s.lastDailyDate === run.date) return stats; // aynı gün iki kez sayılmaz
  s.runsPlayed += 1;
  s.wordsSolved += solvedCount(run);
  s.bestScore = Math.max(s.bestScore, run.totalPoints);
  for (const w of run.words) {
    s.byLength[w.length].played += 1;
    if (w.status === 'solved') s.byLength[w.length].solved += 1;
  }
  if (run.kind === 'daily') {
    s.currentStreak = s.lastDailyDate && addDays(s.lastDailyDate, 1) === run.date ? s.currentStreak + 1 : 1;
    s.maxStreak = Math.max(s.maxStreak, s.currentStreak);
    s.lastDailyDate = run.date;
  }
  return { ...stats, [run.kind]: { ...stats[run.kind], [run.mode]: s } };
}

/** Bugün itibarıyla geçerli streak: dün veya bugün oynanmadıysa 0. */
export function effectiveStreak(s: ModeStats, today: string): number {
  if (!s.lastDailyDate) return 0;
  if (s.lastDailyDate === today || addDays(s.lastDailyDate, 1) === today) return s.currentStreak;
  return 0;
}

/** Eksik/bozuk alanları varsayılanla doldurur (kayıt bozuksa uygulama çökmesin). */
export function sanitizeStats(raw: unknown): Stats {
  const base = emptyStats();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Record<RunKind, Partial<Record<Mode, Partial<ModeStats>>>>>;
  for (const kind of ['daily', 'free'] as RunKind[]) {
    for (const mode of ['untimed', 'relaxed', 'hard'] as Mode[]) {
      const src = r[kind]?.[mode];
      if (!src || typeof src !== 'object') continue;
      const d = base[kind][mode];
      const num = (v: unknown, f: number) => (typeof v === 'number' && Number.isFinite(v) ? v : f);
      d.runsPlayed = num(src.runsPlayed, 0);
      d.wordsSolved = num(src.wordsSolved, 0);
      d.bestScore = num(src.bestScore, 0);
      d.currentStreak = num(src.currentStreak, 0);
      d.maxStreak = num(src.maxStreak, 0);
      if (typeof src.lastDailyDate === 'string') d.lastDailyDate = src.lastDailyDate;
      for (const len of [4, 5, 6] as Len[]) {
        const b = src.byLength?.[len];
        if (b) d.byLength[len] = { played: num(b.played, 0), solved: num(b.solved, 0) };
      }
    }
  }
  return base;
}
