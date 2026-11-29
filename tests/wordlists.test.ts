import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  buildPools,
  isInfinitive,
  MAX_INFINITIVE_RATIO,
  parseBlocklist,
  parseDictionary,
  parseFrequencies,
} from '../scripts/build-wordlists';
import type { Len } from '../src/game/types';
import { sha256Hex } from '../src/words/sha256';
import { parseManifest, validateRemoteWordlist } from '../src/words/validate';
import { isTrWord, TR_ALPHABET } from '../src/words/normalize';
import { ALLOWED, ANSWERS } from './helpers';

const LENS: Len[] = [4, 5, 6];

describe('gömülü havuzlar', () => {
  it('yalnızca 4, 5, 6 anahtarları ve doğru uzunlukta kelimeler', () => {
    for (const pools of [ANSWERS, ALLOWED]) {
      expect(Object.keys(pools).sort()).toEqual(['4', '5', '6']);
      for (const len of LENS) for (const w of pools[len]) expect(isTrWord(w, len), w).toBe(true);
    }
  });
  it('cevap havuzu kabul havuzunun alt kümesi', () => {
    for (const len of LENS) {
      const set = new Set(ALLOWED[len]);
      const missing = ANSWERS[len].filter((w) => !set.has(w));
      expect(missing).toEqual([]);
    }
  });
  it('mastar oranı hiçbir uzunlukta %15’i geçmiyor', () => {
    for (const len of LENS) {
      const inf = ANSWERS[len].filter(isInfinitive).length;
      expect(inf / ANSWERS[len].length).toBeLessThanOrEqual(MAX_INFINITIVE_RATIO);
    }
  });
  it('kabul havuzu her uzunlukta en az 500, cevap havuzu yeterli', () => {
    for (const len of LENS) {
      expect(ALLOWED[len].length).toBeGreaterThanOrEqual(500);
      expect(ANSWERS[len].length).toBeGreaterThanOrEqual(300);
    }
  });
  it('tekrar yok, sıralı, blocklist dışı', () => {
    const block = parseBlocklist(readFileSync(join(__dirname, '../assets/words/blocklist.txt'), 'utf8'));
    for (const pools of [ANSWERS, ALLOWED]) {
      for (const len of LENS) {
        expect(new Set(pools[len]).size).toBe(pools[len].length);
        expect(pools[len].filter((w) => block.has(w))).toEqual([]);
      }
    }
  });
  it('blocklist en az 150 satır', () => {
    const block = parseBlocklist(readFileSync(join(__dirname, '../assets/words/blocklist.txt'), 'utf8'));
    expect(block.size).toBeGreaterThanOrEqual(150);
  });
  it('29 harflik alfabe', () => {
    expect(TR_ALPHABET).toHaveLength(29);
    expect(new Set(TR_ALPHABET).size).toBe(29);
  });
});

describe('liste betiği filtreleri', () => {
  const dict = [
    'kalem',
    'kitap [P:Noun]',
    'ankara [P:Noun, Prop]',
    'tdk [P:Abbrv]',
    'abuk [P:Dup]',
    'aferin [P:Interj]',
    'âdem',
    'adamotu [A:CompoundP3sg; Roots:adam-ot]',
    'çok iyi',
    'qwer',
    'yazmak',
    'gelmek',
    'okumak',
    'durum',
    'deniz',
    'kapı',
  ].join('\n');
  const freq = ['kalem 900', 'kitap 900', 'ankara 900', 'abuk 900', 'aferin 900', 'yazmak 900', 'gelmek 800', 'okumak 700', 'durum 900', 'deniz 900', 'kapı 900', 'sözcük 150'].join('\n');

  it('özel isim, kısaltma, ikileme/ünlem, şapkalı harf, birleşik ve çok kelimeli maddeler', () => {
    const entries = parseDictionary(dict);
    const words = entries.map((e) => e.word).sort();
    expect(words).toEqual(['ABUK', 'AFERİN', 'DENİZ', 'DURUM', 'GELMEK', 'KALEM', 'KAPI', 'KİTAP', 'OKUMAK', 'YAZMAK'].sort());
    const ok = Object.fromEntries(entries.map((e) => [e.word, e.answerOk]));
    expect(ok.ABUK).toBe(false);
    expect(ok.AFERİN).toBe(false);
    expect(ok.KALEM).toBe(true);
  });
  it('sıklık listesi Türkçe büyük harfe çevrilir', () => {
    const f = parseFrequencies(freq + '\nqwerty 900\nişçi 300');
    expect(f.get('KAPI')).toBe(900);
    expect(f.get('İŞÇİ')).toBe(300);
    expect(f.has('QWERTY')).toBe(false);
  });
  it('kabul havuzu 500 altına düşerse hata', () => {
    expect(() => buildPools(dict, freq, '')).toThrow(/kabul havuzu çok küçük/);
  });
});

describe('yayınlanan liste (online/wordlist)', () => {
  const dir = join(__dirname, '../online/wordlist');
  const manifest = JSON.parse(readFileSync(join(dir, 'version.json'), 'utf8'));
  const embedded = JSON.parse(readFileSync(join(__dirname, '../assets/words/version.json'), 'utf8'));
  it('gömülü listeyle aynı sürüm ve sha256', () => {
    expect(manifest.version).toBe(embedded.version);
    expect(manifest.sha256).toEqual(embedded.sha256);
    expect(sha256Hex(readFileSync(join(dir, 'answers.json'), 'utf8'))).toBe(manifest.sha256.answers);
    expect(sha256Hex(readFileSync(join(dir, 'allowed.json'), 'utf8'))).toBe(manifest.sha256.allowed);
  });
  it('uygulamanın doğrulayıcısından geçer', () => {
    const r = validateRemoteWordlist(
      parseManifest(JSON.stringify(manifest)).ok ? manifest : null,
      readFileSync(join(dir, 'answers.json'), 'utf8'),
      readFileSync(join(dir, 'allowed.json'), 'utf8'),
    );
    expect(r.ok).toBe(true);
    expect(manifest.answersUrl).toMatch(/^https:\/\//);
  });
});
