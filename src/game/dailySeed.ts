import { ROUND_LENGTHS } from './engine';
import type { Len, Pools } from './types';

/** mulberry32: küçük, hızlı, her platformda aynı sonucu veren 32 bit PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** '2026-11-28' → 20261128 */
export function dateSeed(date: string): number {
  return Number(date.replace(/-/g, ''));
}

/** Cihazın yerel tarihi, YYYY-MM-DD. */
export function localDate(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** YYYY-MM-DD tarihine gün ekler (yerel takvim, saat dilimi kaymasından etkilenmez). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + days, 12));
}

/** '2026-11-28' → '28.11.2026' */
export function displayDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}.${m}.${y}`;
}

/** Her uzunluk için havuzdan tekrarsız `perLength` kelime seçer; sonuç 4→6 sıralı. */
export function pickWords(pools: Pools, seed: number, perLength = 3): string[] {
  const rnd = mulberry32(seed);
  const out: string[] = [];
  const lengths = [...new Set(ROUND_LENGTHS)] as Len[];
  for (const len of lengths) {
    const pool = pools[len];
    if (!pool || pool.length < perLength) throw new Error(`${len} harfli cevap havuzu yetersiz`);
    const chosen = new Set<number>();
    while (chosen.size < perLength) chosen.add(Math.floor(rnd() * pool.length));
    for (const i of chosen) out.push(pool[i]);
  }
  return out;
}

export function dailyWords(pools: Pools, date: string): string[] {
  return pickWords(pools, dateSeed(date));
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 4294967296) >>> 0;
}
