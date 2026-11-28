import { describe, expect, it } from 'vitest';

import {
  createTimer,
  isExpired,
  pauseTimer,
  remainingMs,
  remainingSeconds,
  resumeTimer,
  secondsPerGuess,
} from '../src/game/timer';

describe('süre tablosu', () => {
  it('rahat: 30/45/60, zorlu: 20/30/40, süresiz: yok', () => {
    expect([4, 5, 6].map((l) => secondsPerGuess('relaxed', l as 4))).toEqual([30, 45, 60]);
    expect([4, 5, 6].map((l) => secondsPerGuess('hard', l as 4))).toEqual([20, 30, 40]);
    expect(secondsPerGuess('untimed', 5)).toBeNull();
  });
});

describe('Date.now tabanlı sayaç', () => {
  it('sahte zaman atlamasında doğru değeri verir', () => {
    let now = 1_000_000;
    const t = createTimer(30_000, now);
    now += 12_345; // örn. JS iş parçacığı takıldı, interval hiç çalışmadı
    expect(remainingMs(t, now)).toBe(17_655);
    expect(remainingSeconds(t, now)).toBe(18);
    now += 60_000;
    expect(remainingMs(t, now)).toBe(0);
    expect(isExpired(t, now)).toBe(true);
  });
  it('arka planda durur, öne gelince kaldığı yerden devam eder', () => {
    let now = 0;
    let t = createTimer(45_000, now);
    now = 10_000;
    t = pauseTimer(t, now);
    now = 10_000 + 3_600_000; // bir saat arka planda / cihaz uykuda
    expect(remainingMs(t, now)).toBe(35_000);
    t = resumeTimer(t, now);
    now += 5_000;
    expect(remainingMs(t, now)).toBe(30_000);
  });
  it('saat geri alınsa da süre artmaz', () => {
    const t = createTimer(20_000, 50_000);
    expect(remainingMs(t, 40_000)).toBe(20_000);
  });
  it('kaydedilmiş geçen süreyle devam', () => {
    const t = createTimer(30_000, 0, 25_000);
    expect(remainingMs(t, 1_000)).toBe(4_000);
  });
});
