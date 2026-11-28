import { describe, expect, it } from 'vitest';

import { addDays, dailyWords, dateSeed, localDate, mulberry32, pickWords } from '../src/game/dailySeed';
import { ANSWERS } from './helpers';

describe('günlük seed', () => {
  it('YYYYMMDD tam sayısı', () => {
    expect(dateSeed('2026-11-28')).toBe(20261128);
  });
  it('mulberry32 deterministik ve [0,1) aralığında', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
  it('aynı tarih 100 çağrıda aynı 9 kelimeyi verir', () => {
    const first = dailyWords(ANSWERS, '2026-11-28');
    for (let i = 0; i < 100; i++) expect(dailyWords(ANSWERS, '2026-11-28')).toEqual(first);
    expect(dailyWords(ANSWERS, '2026-11-29')).not.toEqual(first);
  });
  it('bir turdaki 9 kelimenin hepsi farklı ve sırası 4→6 (365 gün)', () => {
    let date = '2026-01-01';
    for (let d = 0; d < 365; d++) {
      const w = dailyWords(ANSWERS, date);
      expect(w).toHaveLength(9);
      expect(new Set(w).size).toBe(9);
      expect(w.map((x) => Array.from(x).length)).toEqual([4, 4, 4, 5, 5, 5, 6, 6, 6]);
      date = addDays(date, 1);
    }
  });
  it('serbest oyun seed’i de 9 farklı kelime verir', () => {
    for (let s = 0; s < 200; s++) expect(new Set(pickWords(ANSWERS, s * 7919)).size).toBe(9);
  });
  it('yerel tarih ve gün ekleme', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
