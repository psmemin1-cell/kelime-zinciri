/** Kayıt şeması: sürüm geçişleri ve bozuk kayıt ayıklama (saf fonksiyonlar). */
import { MAX_GUESSES, ROUND_LENGTHS, ROUND_SIZE } from '../game/engine';
import type { Mark, Mode, Run, WordState } from '../game/types';
import { isTrWord } from '../words/normalize';

export const SCHEMA_VERSION = 1;

export const KEYS = {
  schemaVersion: 'wz:schemaVersion',
  settings: 'wz:settings',
  stats: 'wz:stats',
  daily: (date: string) => `wz:run:daily:${date}`,
  dailyPrefix: 'wz:run:daily:',
  free: 'wz:run:free:current',
  wordlist: 'wz:wordlist',
  meaning: (word: string) => `wz:meaning:${word}`,
} as const;

/**
 * Sürüm geçişleri: MIGRATIONS[n], n sürümünden n+1'e geçer. Kullanıcı verisi silinmez;
 * yeni alanlar varsayılanla eklenir. (Sürüm 0 = şema anahtarı olmayan ilk kurulum.)
 */
export type KV = Map<string, string>;
export const MIGRATIONS: Record<number, (kv: KV) => KV> = {
  0: (kv) => kv,
};

export function migrate(kv: KV, from: number): KV {
  let cur = kv;
  for (let v = Math.max(0, from); v < SCHEMA_VERSION; v++) {
    const step = MIGRATIONS[v];
    if (step) cur = step(cur);
  }
  return cur;
}

const MARKS: Mark[] = ['green', 'yellow', 'gray'];
const MODES: Mode[] = ['untimed', 'relaxed', 'hard'];

function sanitizeWord(raw: unknown, i: number): WordState | null {
  if (!raw || typeof raw !== 'object') return null;
  const w = raw as Partial<WordState>;
  const length = ROUND_LENGTHS[i];
  if (w.length !== length || typeof w.answer !== 'string' || !isTrWord(w.answer, length)) return null;
  if (!Array.isArray(w.guesses) || !Array.isArray(w.marks) || w.guesses.length !== w.marks.length) return null;
  if (w.guesses.length > MAX_GUESSES) return null;
  for (let g = 0; g < w.guesses.length; g++) {
    const guess = w.guesses[g];
    const marks = w.marks[g];
    if (typeof guess !== 'string' || (guess !== '' && !isTrWord(guess, length))) return null;
    if (!Array.isArray(marks) || marks.length !== length || !marks.every((m) => MARKS.includes(m))) return null;
  }
  if (w.status !== 'pending' && w.status !== 'solved' && w.status !== 'missed') return null;
  const points = typeof w.points === 'number' && Number.isFinite(w.points) ? w.points : 0;
  const out: WordState = { length, answer: w.answer, guesses: w.guesses, marks: w.marks, status: w.status, points };
  if (typeof w.secondsLeftOnSolve === 'number') out.secondsLeftOnSolve = w.secondsLeftOnSolve;
  return out;
}

/** Ayrıştırılamayan ya da tutarsız tur kaydı için null döner (o kayıt atılır, uygulama çökmez). */
export function sanitizeRun(raw: unknown): Run | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Run>;
  if (typeof r.id !== 'string' || (r.kind !== 'daily' && r.kind !== 'free')) return null;
  if (typeof r.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return null;
  if (!MODES.includes(r.mode as Mode)) return null;
  if (!Array.isArray(r.words) || r.words.length !== ROUND_SIZE) return null;
  const words: WordState[] = [];
  for (let i = 0; i < ROUND_SIZE; i++) {
    const w = sanitizeWord(r.words[i], i);
    if (!w) return null;
    words.push(w);
  }
  const currentIndex = typeof r.currentIndex === 'number' ? Math.max(0, Math.min(ROUND_SIZE, Math.floor(r.currentIndex))) : 0;
  const run: Run = {
    id: r.id,
    kind: r.kind,
    date: r.date,
    mode: r.mode as Mode,
    listVersion: typeof r.listVersion === 'number' ? r.listVersion : 0,
    words,
    currentIndex,
    totalPoints: words.reduce((s, w) => s + w.points, 0),
    startedAt: typeof r.startedAt === 'number' ? r.startedAt : 0,
  };
  if (typeof r.finishedAt === 'number') run.finishedAt = r.finishedAt;
  else if (currentIndex >= ROUND_SIZE) run.finishedAt = run.startedAt;
  if (typeof r.guessElapsedMs === 'number' && r.guessElapsedMs >= 0) run.guessElapsedMs = r.guessElapsedMs;
  return run;
}

export function safeParse(text: string | null): unknown {
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Günlük tur kayıtlarından `keepDays` günden eskilerini seçer (istatistik ayrı anahtarda, korunur). */
export function expiredDailyKeys(keys: readonly string[], today: string, keepDays = 30): string[] {
  const [y, m, d] = today.split('-').map(Number);
  const cutoff = new Date(y, m - 1, d - keepDays, 12);
  const p = (n: number) => String(n).padStart(2, '0');
  const cutoffStr = `${cutoff.getFullYear()}-${p(cutoff.getMonth() + 1)}-${p(cutoff.getDate())}`;
  return keys.filter((k) => {
    if (!k.startsWith(KEYS.dailyPrefix)) return false;
    const date = k.slice(KEYS.dailyPrefix.length);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && date < cutoffStr;
  });
}
