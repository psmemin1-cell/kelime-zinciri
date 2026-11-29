import { letters } from '../words/normalize';
import { pointsForSolve } from './scoring';
import type { Len, Mark, Mode, Run, RunKind, WordState } from './types';

/** Bir tur: 4, 5 ve 6 harfliden üçer kelime, kısadan uzuna. */
export const ROUND_LENGTHS: readonly Len[] = [4, 4, 4, 5, 5, 5, 6, 6, 6];
export const ROUND_SIZE = ROUND_LENGTHS.length;

/** Her kelime için tahmin hakkı (4, 5 ve 6 harfte aynı). */
export const MAX_GUESSES = 6;

export function maxGuesses(_length: Len): number {
  return MAX_GUESSES;
}

/**
 * İki geçişli Wordle renklendirmesi (çift harf kuralı doğru işler).
 * 1. geçiş: tam isabetler yeşil, cevaptaki o harfler sayma tablosundan düşer.
 * 2. geçiş: kalan harflere soldan sağa sarı; tablo biterse gri.
 */
export function evaluateGuess(guess: string, answer: string): Mark[] {
  const g = letters(guess);
  const a = letters(answer);
  if (g.length !== a.length) throw new Error('Tahmin ve cevap uzunluğu farklı');
  const marks: Mark[] = new Array(g.length).fill('gray');
  const remaining = new Map<string, number>();
  for (let i = 0; i < a.length; i++) {
    if (g[i] === a[i]) marks[i] = 'green';
    else remaining.set(a[i], (remaining.get(a[i]) ?? 0) + 1);
  }
  for (let i = 0; i < g.length; i++) {
    if (marks[i] === 'green') continue;
    const left = remaining.get(g[i]) ?? 0;
    if (left > 0) {
      marks[i] = 'yellow';
      remaining.set(g[i], left - 1);
    }
  }
  return marks;
}

const MARK_RANK: Record<Mark, number> = { gray: 1, yellow: 2, green: 3 };

/** Klavye durumu: her harf için en iyi işaret korunur (yeşil > sarı > gri > dokunulmamış). */
export function keyboardMarks(word: WordState | undefined): Record<string, Mark> {
  const out: Record<string, Mark> = {};
  if (!word) return out;
  word.guesses.forEach((g, gi) => {
    const ls = letters(g);
    ls.forEach((ch, i) => {
      const m = word.marks[gi]?.[i];
      if (!m) return;
      const prev = out[ch];
      if (!prev || MARK_RANK[m] > MARK_RANK[prev]) out[ch] = m;
    });
  });
  return out;
}

export function createWordState(answer: string): WordState {
  const length = letters(answer).length as Len;
  return { length, answer, guesses: [], marks: [], status: 'pending', points: 0 };
}

export function createRun(opts: {
  id: string;
  kind: RunKind;
  date: string;
  mode: Mode;
  listVersion: number;
  answers: string[];
  now: number;
}): Run {
  if (opts.answers.length !== ROUND_SIZE) throw new Error('Bir tur tam 9 kelime olmalı');
  const words = opts.answers.map(createWordState);
  words.forEach((w, i) => {
    if (w.length !== ROUND_LENGTHS[i]) throw new Error(`Kelime ${i + 1} yanlış uzunlukta: ${w.answer}`);
  });
  return {
    id: opts.id,
    kind: opts.kind,
    date: opts.date,
    mode: opts.mode,
    listVersion: opts.listVersion,
    words,
    currentIndex: 0,
    totalPoints: 0,
    startedAt: opts.now,
  };
}

export function currentWord(run: Run): WordState | undefined {
  return run.words[run.currentIndex];
}

export function isRunFinished(run: Run): boolean {
  return run.finishedAt !== undefined || run.currentIndex >= ROUND_SIZE;
}

export function guessesLeft(word: WordState): number {
  return maxGuesses(word.length) - word.guesses.length;
}

export type SubmitResult =
  | { kind: 'incomplete' }
  | { kind: 'not-in-list' }
  | { kind: 'not-pending' }
  | { kind: 'accepted'; run: Run; marks: Mark[]; outcome: 'continue' | 'solved' | 'missed' };

function replaceWord(run: Run, word: WordState): Run {
  const words = run.words.slice();
  words[run.currentIndex] = word;
  const totalPoints = words.reduce((s, w) => s + w.points, 0);
  return { ...run, words, totalPoints, guessElapsedMs: undefined };
}

/**
 * Tahmini değerlendirir. Eksik harfli veya listede olmayan tahmin hak harcamaz.
 * `isAllowed` kabul havuzu kontrolüdür; cevabın kendisi her zaman kabul edilir.
 */
export function submitGuess(
  run: Run,
  guess: string,
  isAllowed: (word: string) => boolean,
  secondsLeft?: number,
): SubmitResult {
  const word = currentWord(run);
  if (!word || word.status !== 'pending') return { kind: 'not-pending' };
  if (letters(guess).length !== word.length) return { kind: 'incomplete' };
  if (guess !== word.answer && !isAllowed(guess)) return { kind: 'not-in-list' };

  const marks = evaluateGuess(guess, word.answer);
  const next: WordState = { ...word, guesses: [...word.guesses, guess], marks: [...word.marks, marks] };
  let outcome: 'continue' | 'solved' | 'missed' = 'continue';
  if (guess === word.answer) {
    outcome = 'solved';
    next.status = 'solved';
    const secs = run.mode === 'untimed' ? 0 : Math.max(0, Math.floor(secondsLeft ?? 0));
    if (run.mode !== 'untimed') next.secondsLeftOnSolve = secs;
    next.points = pointsForSolve(word.length, maxGuesses(word.length) - next.guesses.length, secs);
  } else if (next.guesses.length >= maxGuesses(word.length)) {
    outcome = 'missed';
    next.status = 'missed';
    next.points = 0;
  }
  return { kind: 'accepted', run: replaceWord(run, next), marks, outcome };
}

/** Süre doldu: satır boş ve gri işaretlenir, bir hak düşer. Son haksa kelime kaçırılır. */
export function timeoutGuess(run: Run): { run: Run; outcome: 'continue' | 'missed' } | null {
  const word = currentWord(run);
  if (!word || word.status !== 'pending') return null;
  const marks: Mark[] = new Array(word.length).fill('gray');
  const next: WordState = { ...word, guesses: [...word.guesses, ''], marks: [...word.marks, marks] };
  let outcome: 'continue' | 'missed' = 'continue';
  if (next.guesses.length >= maxGuesses(word.length)) {
    next.status = 'missed';
    next.points = 0;
    outcome = 'missed';
  }
  return { run: replaceWord(run, next), outcome };
}

/** Bir sonraki kelimeye geçer; 9. kelimeden sonra turu bitirir. */
export function advance(run: Run, now: number): Run {
  const word = currentWord(run);
  if (!word || word.status === 'pending') return run;
  const nextIndex = run.currentIndex + 1;
  const next: Run = { ...run, currentIndex: nextIndex, guessElapsedMs: undefined };
  if (nextIndex >= ROUND_SIZE) next.finishedAt = now;
  return next;
}

export function solvedCount(run: Run): number {
  return run.words.filter((w) => w.status === 'solved').length;
}
