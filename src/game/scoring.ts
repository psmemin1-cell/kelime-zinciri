import type { Len } from './types';

/** Puanlama sabitleri — oyunun tek puan kaynağı. */
export const SCORING = {
  base: 10,
  perGuessLeft: 5,
  perSecondLeft: 1,
  lengthMultiplier: { 4: 1.0, 5: 1.25, 6: 1.5 } as Record<Len, number>,
  missed: 0,
} as const;

/**
 * Bulunan kelimenin puanı:
 * (10 + kalan hak × 5 + kalan saniye × 1) × uzunluk çarpanı, en yakın tam sayıya yuvarlanır.
 */
export function pointsForSolve(length: Len, guessesLeft: number, secondsLeft = 0): number {
  const raw =
    SCORING.base +
    Math.max(0, guessesLeft) * SCORING.perGuessLeft +
    Math.max(0, Math.floor(secondsLeft)) * SCORING.perSecondLeft;
  return Math.round(raw * SCORING.lengthMultiplier[length]);
}
