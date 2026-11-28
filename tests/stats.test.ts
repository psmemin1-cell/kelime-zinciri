import { describe, expect, it } from 'vitest';

import { advance, createRun, submitGuess } from '../src/game/engine';
import { shareText } from '../src/game/share';
import { applyFinishedRun, effectiveStreak, emptyStats, sanitizeStats } from '../src/game/stats';
import type { Run } from '../src/game/types';
import { expiredDailyKeys, migrate, safeParse, sanitizeRun, SCHEMA_VERSION } from '../src/store/migrate';

const NINE = ['ABLA', 'ADAM', 'AĞAÇ', 'BADEM', 'BALIK', 'BAHAR', 'BALKON', 'BARDAK', 'BAYRAK'];

function finishedRun(date: string, kind: Run['kind'] = 'daily', mode: Run['mode'] = 'untimed'): Run {
  let run = createRun({ id: `${kind}-${date}`, kind, date, mode, listVersion: 1, answers: NINE, now: 0 });
  for (let i = 0; i < 9; i++) {
    const w = run.words[i];
    const guess = i === 2 ? w.answer.replace(/./g, 'Z') : w.answer;
    for (let g = 0; g < (i === 2 ? w.length : 1); g++) {
      const r = submitGuess(run, guess, () => true);
      if (r.kind !== 'accepted') throw new Error(r.kind);
      run = r.run;
    }
    run = advance(run, 99);
  }
  return run;
}

describe('istatistik', () => {
  it('günlük streak art arda günlerde artar, gün atlanınca sıfırlanır', () => {
    let s = emptyStats();
    s = applyFinishedRun(s, finishedRun('2026-11-27'));
    s = applyFinishedRun(s, finishedRun('2026-11-28'));
    expect(s.daily.untimed.currentStreak).toBe(2);
    expect(effectiveStreak(s.daily.untimed, '2026-11-29')).toBe(2);
    expect(effectiveStreak(s.daily.untimed, '2026-11-30')).toBe(0);
    s = applyFinishedRun(s, finishedRun('2026-11-30'));
    expect(s.daily.untimed.currentStreak).toBe(1);
    expect(s.daily.untimed.maxStreak).toBe(2);
  });
  it('aynı gün iki kez sayılmaz', () => {
    let s = applyFinishedRun(emptyStats(), finishedRun('2026-11-28'));
    s = applyFinishedRun(s, finishedRun('2026-11-28'));
    expect(s.daily.untimed.runsPlayed).toBe(1);
  });
  it('serbest oyun streak’e ve günlüğe dokunmaz; modlar ayrı', () => {
    let s = applyFinishedRun(emptyStats(), finishedRun('2026-11-28', 'free', 'relaxed'));
    expect(s.daily.relaxed.runsPlayed).toBe(0);
    expect(s.free.relaxed.runsPlayed).toBe(1);
    expect(s.free.relaxed.currentStreak).toBe(0);
    expect(s.free.untimed.runsPlayed).toBe(0);
    expect(s.free.relaxed.wordsSolved).toBe(8);
    expect(s.free.relaxed.byLength[4]).toEqual({ played: 3, solved: 2 });
  });
  it('bozuk istatistik kaydı varsayılanlarla onarılır', () => {
    expect(sanitizeStats('çöp')).toEqual(emptyStats());
    const s = sanitizeStats({ daily: { hard: { runsPlayed: 3, bestScore: 'x' } } });
    expect(s.daily.hard.runsPlayed).toBe(3);
    expect(s.daily.hard.bestScore).toBe(0);
  });
});

describe('paylaşım', () => {
  it('kelimeleri sızdırmaz ve biçime uyar', () => {
    const run = finishedRun('2026-11-28');
    const text = shareText(run);
    for (const w of NINE) expect(text).not.toContain(w);
    const lines = text.split('\n');
    expect(lines[0]).toBe('Kelime Zinciri · 28.11.2026');
    expect(lines[1]).toBe(`8/9 · ${run.totalPoints} puan · Süresiz`);
    expect(lines[2]).toBe('4⃣ 1️⃣ 1️⃣ ❌');
    expect(lines).toHaveLength(5);
  });
});

describe('kayıt', () => {
  it('geçerli tur kaydı aynen geri okunur', () => {
    const run = finishedRun('2026-11-28');
    expect(sanitizeRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
  });
  it('bozuk kayıt atılır (null), çökmez', () => {
    expect(sanitizeRun(safeParse('{bozuk'))).toBeNull();
    expect(sanitizeRun({ id: 'x' })).toBeNull();
    const run = finishedRun('2026-11-28');
    const broken = JSON.parse(JSON.stringify(run));
    broken.words[0].answer = 'abla';
    expect(sanitizeRun(broken)).toBeNull();
  });
  it('30 günden eski günlük kayıtlar seçilir', () => {
    const keys = ['wz:run:daily:2026-10-01', 'wz:run:daily:2026-10-29', 'wz:run:daily:2026-11-28', 'wz:stats'];
    expect(expiredDailyKeys(keys, '2026-11-28')).toEqual(['wz:run:daily:2026-10-01']);
  });
  it('şema geçişi veriyi silmez', () => {
    const kv = new Map([['wz:stats', '{"a":1}']]);
    expect(migrate(kv, 0).get('wz:stats')).toBe('{"a":1}');
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(1);
  });
});
