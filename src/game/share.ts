import { displayDate } from './dailySeed';
import { ROUND_LENGTHS, solvedCount } from './engine';
import { MODE_LABEL } from './timer';
import type { Len, Run } from './types';

const KEYCAP_PLAIN: Record<Len, string> = { 4: '4⃣', 5: '5⃣', 6: '6⃣' };
const keycap = (n: number) => `${n}️⃣`;

/** Paylaşım metni: yalnızca tahmin sayıları, kelimeler asla yer almaz. */
export function shareText(run: Run): string {
  const head =
    run.kind === 'daily' ? `Kelime Zinciri · ${displayDate(run.date)}` : 'Kelime Zinciri · Serbest oyun';
  const lines = [head, `${solvedCount(run)}/9 · ${run.totalPoints} puan · ${MODE_LABEL[run.mode]}`];
  for (const len of [4, 5, 6] as Len[]) {
    const cells = run.words
      .filter((_, i) => ROUND_LENGTHS[i] === len)
      .map((w) => (w.status === 'solved' ? keycap(w.guesses.length) : '❌'));
    lines.push(`${KEYCAP_PLAIN[len]} ${cells.join(' ')}`);
  }
  return lines.join('\n');
}
