export type Mark = 'green' | 'yellow' | 'gray';
export type Mode = 'untimed' | 'relaxed' | 'hard';
export type Len = 4 | 5 | 6;
export type RunKind = 'daily' | 'free';

export type WordState = {
  length: Len;
  answer: string; // BÜYÜK harf
  guesses: string[]; // gönderilmiş tahminler, sırayla ('' = süresi dolmuş boş satır)
  marks: Mark[][]; // her tahminin renk dizisi
  status: 'pending' | 'solved' | 'missed';
  secondsLeftOnSolve?: number; // süreli modda puan için
  points: number;
};

export type Run = {
  id: string; // 'daily-2026-11-28' | 'free-<uuid>'
  kind: RunKind;
  date: string; // YYYY-MM-DD, cihazın yerel tarihi
  mode: Mode;
  listVersion: number;
  words: WordState[]; // tam 9, 4→6 sıralı
  currentIndex: number;
  totalPoints: number;
  startedAt: number;
  finishedAt?: number;
  /** Süreli modda o anki tahmin için geçmiş süre (ms); uygulama kapatılıp açılınca süre buradan devam eder. */
  guessElapsedMs?: number;
};

export type Pools = Record<Len, string[]>;
