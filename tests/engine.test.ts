import { describe, expect, it } from 'vitest';

import {
  advance,
  createRun,
  evaluateGuess,
  keyboardMarks,
  maxGuesses,
  ROUND_LENGTHS,
  submitGuess,
  timeoutGuess,
} from '../src/game/engine';
import { pointsForSolve, SCORING } from '../src/game/scoring';
import type { Run } from '../src/game/types';

const NINE = ['ABLA', 'ADAM', 'AĞAÇ', 'BADEM', 'BALIK', 'BAHAR', 'BALKON', 'BARDAK', 'BAYRAK'];
const newRun = (mode: Run['mode'] = 'untimed') =>
  createRun({ id: 'free-x', kind: 'free', date: '2026-11-28', mode, listVersion: 1, answers: NINE, now: 0 });
const allowAll = () => true;

describe('renklendirme', () => {
  it('çift harf: KALEM / KELLE → yeşil, sarı, yeşil, gri, gri', () => {
    expect(evaluateGuess('KELLE', 'KALEM')).toEqual(['green', 'yellow', 'green', 'gray', 'gray']);
  });
  it('tam isabet sarıdan önce sayılır', () => {
    // cevapta tek A var ve 4. sırada yerinde; baştaki A gri olmalı
    expect(evaluateGuess('ABBA', 'BBBA')).toEqual(['gray', 'green', 'green', 'green']);
    expect(evaluateGuess('ANNE', 'NANE')).toEqual(['yellow', 'yellow', 'green', 'green']);
  });
  it('İ ve I farklı harflerdir', () => {
    expect(evaluateGuess('KIRA', 'KİRA')).toEqual(['green', 'gray', 'green', 'green']);
  });
  it('doğru tahmin tamamen yeşil', () => {
    expect(evaluateGuess('BALKON', 'BALKON').every((m) => m === 'green')).toBe(true);
  });
});

describe('tur yapısı', () => {
  it('tahmin hakkı = harf sayısı: 4→4, 5→5, 6→6', () => {
    expect(maxGuesses(4)).toBe(4);
    expect(maxGuesses(5)).toBe(5);
    expect(maxGuesses(6)).toBe(6);
  });
  it('9 kelime, 4→6 sıralı', () => {
    expect(ROUND_LENGTHS).toEqual([4, 4, 4, 5, 5, 5, 6, 6, 6]);
    expect(newRun().words.map((w) => w.length)).toEqual([...ROUND_LENGTHS]);
  });
  it('yanlış uzunluk sırası reddedilir', () => {
    expect(() =>
      createRun({ id: 'x', kind: 'free', date: '2026-11-28', mode: 'untimed', listVersion: 1, answers: [...NINE].reverse(), now: 0 }),
    ).toThrow();
  });
});

describe('tahmin akışı', () => {
  it('eksik harfli tahmin gönderilemez, hak harcanmaz', () => {
    const r = submitGuess(newRun(), 'ABL', allowAll);
    expect(r.kind).toBe('incomplete');
  });
  it('listede olmayan tahmin hak harcamaz', () => {
    const r = submitGuess(newRun(), 'ZZZZ', () => false);
    expect(r.kind).toBe('not-in-list');
  });
  it('cevap kabul listesinde olmasa da kabul edilir', () => {
    const r = submitGuess(newRun(), 'ABLA', () => false);
    expect(r.kind).toBe('accepted');
  });
  it('bulunan kelime puanlanır: ilk tahminde 4 harf = 10 + 3×5 = 25', () => {
    const r = submitGuess(newRun(), 'ABLA', allowAll);
    if (r.kind !== 'accepted') throw new Error();
    expect(r.outcome).toBe('solved');
    expect(r.run.words[0].points).toBe(25);
    expect(r.run.totalPoints).toBe(25);
  });
  it('haklar bitince kelime kaçırılır, 0 puan, tur sürer', () => {
    let run = newRun();
    for (let i = 0; i < 4; i++) {
      const r = submitGuess(run, 'ADAM', allowAll);
      if (r.kind !== 'accepted') throw new Error();
      run = r.run;
      expect(r.outcome).toBe(i === 3 ? 'missed' : 'continue');
    }
    expect(run.words[0].status).toBe('missed');
    expect(run.words[0].points).toBe(0);
    run = advance(run, 1);
    expect(run.currentIndex).toBe(1);
    expect(run.finishedAt).toBeUndefined();
  });
  it('hepsi kaçırılsa bile tur 9. kelimede biter', () => {
    let run = newRun();
    for (let w = 0; w < 9; w++) {
      const len = run.words[w].length;
      for (let g = 0; g < len; g++) {
        const t = timeoutGuess(run);
        if (!t) throw new Error();
        run = t.run;
      }
      expect(run.words[w].status).toBe('missed');
      run = advance(run, 100 + w);
    }
    expect(run.currentIndex).toBe(9);
    expect(run.finishedAt).toBe(108);
    expect(run.totalPoints).toBe(0);
  });
  it('süre dolunca boş gri satır eklenir ve bir hak düşer', () => {
    const t = timeoutGuess(newRun('relaxed'));
    expect(t?.outcome).toBe('continue');
    expect(t?.run.words[0].guesses).toEqual(['']);
    expect(t?.run.words[0].marks[0]).toEqual(['gray', 'gray', 'gray', 'gray']);
  });
  it('süreli modda kalan saniye puana eklenir ve uzunluk çarpanı uygulanır', () => {
    let run = newRun('relaxed');
    for (let i = 0; i < 3; i++) {
      for (let g = 0; g < 4; g++) run = timeoutGuess(run)!.run;
      run = advance(run, 1);
    }
    const r = submitGuess(run, 'BADEM', allowAll, 20.7);
    if (r.kind !== 'accepted') throw new Error();
    // (10 + 4×5 + 20) × 1.25 = 62.5 → 63
    expect(r.run.words[3].points).toBe(63);
    expect(r.run.words[3].secondsLeftOnSolve).toBe(20);
  });
});

describe('puan', () => {
  it('sabitler tek yerde', () => {
    expect(SCORING.lengthMultiplier).toEqual({ 4: 1, 5: 1.25, 6: 1.5 });
    expect(pointsForSolve(6, 0, 0)).toBe(15);
    expect(pointsForSolve(6, 5, 60)).toBe(Math.round((10 + 25 + 60) * 1.5));
  });
});

describe('klavye durumu', () => {
  it('en iyi durum korunur: yeşil sonra sarı gelse de yeşil kalır', () => {
    let run = newRun();
    for (const g of ['ABCD', 'BAAA']) {
      const r = submitGuess(run, g, allowAll);
      if (r.kind !== 'accepted') throw new Error();
      run = r.run;
    }
    const k = keyboardMarks(run.words[0]);
    expect(k.A).toBe('green'); // ilk tahminde A yerinde
    expect(k.B).toBe('green');
    expect(k.C).toBe('gray');
  });
});
