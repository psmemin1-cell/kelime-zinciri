import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { fetchDailyWords, WordlistManager, type WordlistIO } from '../src/words/loader';
import { sha256Hex } from '../src/words/sha256';
import type { Wordlist } from '../src/words/validate';
import { parseDaily, parsePools } from '../src/words/validate';
import { ALLOWED, allowedText, ANSWERS, answersText } from './helpers';

const EMBEDDED: Wordlist = { version: 1, updatedAt: '2026-11-28', answers: ANSWERS, allowed: ALLOWED };

function memoryIO(remote: Record<string, string>) {
  const kv = new Map<string, string>();
  const files = new Map<string, string>();
  const io: WordlistIO = {
    getItem: async (k) => kv.get(k) ?? null,
    setItem: async (k, v) => void kv.set(k, v),
    readFile: async (n) => files.get(n) ?? null,
    writeFile: async (n, c) => void files.set(n, c),
    deleteFile: async (n) => void files.delete(n),
    fetchText: async (url) => {
      if (!(url in remote)) throw new Error('offline');
      return remote[url];
    },
  };
  return { io, kv, files };
}

const manifest = (over: Partial<{ version: number; answers: string; allowed: string }> = {}) =>
  JSON.stringify({
    version: over.version ?? 2,
    updatedAt: '2026-12-01',
    answersUrl: 'https://x/answers.json',
    allowedUrl: 'https://x/allowed.json',
    sha256: { answers: over.answers ?? sha256Hex(answersText), allowed: over.allowed ?? sha256Hex(allowedText) },
  });

describe('sha256', () => {
  it('bilinen vektörler', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('ĞÜŞİÖÇ')).toBe(
      // node:crypto ile karşılaştır
      createHash('sha256').update('ĞÜŞİÖÇ', 'utf8').digest('hex'),
    );
  });
  it('büyük dosyada node:crypto ile aynı', () => {
    const h = createHash('sha256').update(allowedText, 'utf8').digest('hex');
    expect(sha256Hex(allowedText)).toBe(h);
  });
});

describe('uzak liste güncellemesi', () => {
  it('geçerli liste indirilir ve devreye alınır', async () => {
    const { io } = memoryIO({
      'https://x/version.json': manifest(),
      'https://x/answers.json': answersText,
      'https://x/allowed.json': allowedText,
    });
    const m = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    await m.init(false);
    expect(await m.checkForUpdate({ hasActiveRun: false })).toBe('updated');
    expect(m.active.version).toBe(2);
    expect(m.active.source).toBe('downloaded');
    // yeniden açılışta indirilmiş liste okunur
    const m2 = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    await m2.init(false);
    expect(m2.active.version).toBe(2);
  });

  it('yanlış sha256: tamamen reddedilir, gömülü liste korunur', async () => {
    const { io, files } = memoryIO({
      'https://x/version.json': manifest({ answers: 'deadbeef' }),
      'https://x/answers.json': answersText,
      'https://x/allowed.json': allowedText,
    });
    const m = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    await m.init(false);
    expect(await m.checkForUpdate({ hasActiveRun: false })).toBe('rejected');
    expect(m.active.version).toBe(1);
    expect(m.active.source).toBe('embedded');
    expect(files.size).toBe(0);
  });

  it('tek bir geçersiz karakter bile varsa (sha doğru olsa da) tamamı reddedilir', async () => {
    const bad = answersText.replace('"ABLA"', '"ABLÂ"');
    const { io, files } = memoryIO({
      'https://x/version.json': manifest({ answers: sha256Hex(bad) }),
      'https://x/answers.json': bad,
      'https://x/allowed.json': allowedText,
    });
    const m = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    expect(await m.checkForUpdate({ hasActiveRun: false })).toBe('rejected');
    expect(m.active.version).toBe(1);
    expect(files.size).toBe(0);
  });

  it('yanlış uzunlukta tek satır reddedilir', async () => {
    const bad = answersText.replace('"ABLA"', '"ABLAK"');
    const { io } = memoryIO({
      'https://x/version.json': manifest({ answers: sha256Hex(bad) }),
      'https://x/answers.json': bad,
      'https://x/allowed.json': allowedText,
    });
    const m = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    expect(await m.checkForUpdate({ hasActiveRun: false })).toBe('rejected');
    expect(m.active.version).toBe(1);
  });

  it('yarım tur varken devreye alınmaz, tur bitince uygulanır', async () => {
    const { io } = memoryIO({
      'https://x/version.json': manifest(),
      'https://x/answers.json': answersText,
      'https://x/allowed.json': allowedText,
    });
    const m = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    expect(await m.checkForUpdate({ hasActiveRun: true })).toBe('pending');
    expect(m.active.version).toBe(1);
    expect(await m.applyPendingIfIdle(true)).toBe(false);
    expect(await m.applyPendingIfIdle(false)).toBe(true);
    expect(m.active.version).toBe(2);
  });

  it('günde en fazla bir kez kontrol; internet yoksa sessizce geçer', async () => {
    let now = 1_000_000;
    const { io } = memoryIO({ 'https://x/version.json': manifest({ version: 1 }) });
    const m = new WordlistManager(io, EMBEDDED, 'https://x/version.json', () => now);
    expect(await m.checkForUpdate({ hasActiveRun: false })).toBe('up-to-date');
    now += 60_000;
    expect(await m.checkForUpdate({ hasActiveRun: false })).toBe('too-soon');
    expect(await m.checkForUpdate({ hasActiveRun: false, force: true })).toBe('up-to-date');
    const off = new WordlistManager(memoryIO({}).io, EMBEDDED, 'https://x/version.json');
    expect(await off.checkForUpdate({ hasActiveRun: false })).toBe('offline');
  });

  it('URL boşsa online kısım kapalı', async () => {
    const m = new WordlistManager(memoryIO({}).io, EMBEDDED, '');
    expect(await m.checkForUpdate({ hasActiveRun: false, force: true })).toBe('disabled');
  });

  it('bozuk indirilmiş dosya: gömülü listeye dönülür', async () => {
    const { io, files } = memoryIO({
      'https://x/version.json': manifest(),
      'https://x/answers.json': answersText,
      'https://x/allowed.json': allowedText,
    });
    const m = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    await m.checkForUpdate({ hasActiveRun: false });
    files.set('wordlist-v2.json', '{bozuk');
    const m2 = new WordlistManager(io, EMBEDDED, 'https://x/version.json');
    await m2.init(false);
    expect(m2.active.version).toBe(1);
  });
});

describe('günlük kelimeler', () => {
  const daily = JSON.stringify({
    date: '2026-11-28',
    listVersion: 7,
    words: { 4: ['ABLA', 'ACİL', 'ADAM'], 5: ['BADEM', 'BALIK', 'BAHAR'], 6: ['BALKON', 'BARDAK', 'BAYRAK'] },
  });
  it('geçerli dosya 9 kelime verir', async () => {
    const r = await fetchDailyWords({ fetchText: async () => daily }, 'https://x/', '2026-11-28');
    expect(r?.words).toEqual(['ABLA', 'ACİL', 'ADAM', 'BADEM', 'BALIK', 'BAHAR', 'BALKON', 'BARDAK', 'BAYRAK']);
  });
  it('hata/zaman aşımı/yanlış tarih → null (yerel seed’e düşülür)', async () => {
    expect(await fetchDailyWords({ fetchText: async () => { throw new Error('timeout'); } }, 'https://x', '2026-11-28')).toBeNull();
    expect(await fetchDailyWords({ fetchText: async () => daily }, 'https://x', '2026-11-29')).toBeNull();
    expect(await fetchDailyWords({ fetchText: async () => daily }, '', '2026-11-28')).toBeNull();
    expect(parseDaily(daily.replace('ABLA', 'abla'), '2026-11-28').ok).toBe(false);
  });
  it('parsePools geçersiz yapıları reddeder', () => {
    expect(parsePools('[]').ok).toBe(false);
    expect(parsePools('{"4":[],"5":[],"6":[],"7":[]}').ok).toBe(false);
    expect(parsePools('{"4":["ABLA"],"5":["BADEM"],"6":["BALKON"]}').ok).toBe(true);
  });
});
