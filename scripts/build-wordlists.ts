/**
 * Kaynak sözlüklerden cevap ve kabul havuzlarını üretir.
 *
 *   npm run words
 *
 * Kaynaklar (scripts/sources/, yoksa indirilir):
 *   - Zemberek-NLP master-dictionary.dict (Apache 2.0)
 *   - hermitdave/FrequencyWords tr_50k.txt (MIT)
 *
 * Çıktı: assets/words/answers.json, assets/words/allowed.json  ({ "4": [...], "5": [...], "6": [...] })
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compareTr, isTrWord, letters, toUpperTr } from '../src/words/normalize';

// ---------------------------------------------------------------- ayarlar
/** Cevap havuzu için en düşük kullanım sıklığı (tr_50k sayımı). */
export const ANSWER_MIN_FREQ = 500;
/** Kabul havuzuna eklenecek sıklık listesi formları için en düşük sıklık. */
export const ALLOWED_MIN_FREQ = 100;
/** Uzunluk başına cevap havuzunda izin verilen en yüksek mastar (-mak/-mek) oranı. */
export const MAX_INFINITIVE_RATIO = 0.15;
/** Kabul havuzu bir uzunlukta bunun altına düşerse betik hata verir. */
export const MIN_ALLOWED_PER_LENGTH = 500;
export const LENGTHS = [4, 5, 6] as const;
/**
 * Uygulamanın arka planda indireceği listelerin yayın adresi. `online/wordlist/` klasörü
 * bu adreste herkese açık sunulmalı (bkz. README, "Kelime listesi güncellemesi").
 */
export const PUBLISH_BASE_URL =
  'https://raw.githubusercontent.com/psmemin1-cell/games/main/kelime-zinciri/online/wordlist';

const SOURCES = {
  dict: {
    file: 'master-dictionary.dict',
    url: 'https://raw.githubusercontent.com/ahmetaa/zemberek-nlp/master/morphology/src/main/resources/tr/master-dictionary.dict',
  },
  freq: {
    file: 'tr_50k.txt',
    url: 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/tr/tr_50k.txt',
  },
};

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = join(ROOT, 'scripts', 'sources');
const OUT_DIR = join(ROOT, 'assets', 'words');
const ONLINE_DIR = join(ROOT, 'online', 'wordlist');

type Pools = Record<string, string[]>;

async function source(key: keyof typeof SOURCES): Promise<string> {
  const { file, url } = SOURCES[key];
  const path = join(SRC_DIR, file);
  if (!existsSync(path)) {
    console.log(`İndiriliyor: ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} indirilemedi: HTTP ${res.status}`);
    mkdirSync(SRC_DIR, { recursive: true });
    writeFileSync(path, await res.text());
  }
  return readFileSync(path, 'utf8');
}

export const isInfinitive = (w: string) => w.endsWith('MAK') || w.endsWith('MEK');

type DictEntry = { word: string; answerOk: boolean };

/** Zemberek sözlüğünü ayrıştırıp temiz maddeleri döndürür (BÜYÜK harf, 4–6, 29 harf). */
export function parseDictionary(text: string): DictEntry[] {
  const out = new Map<string, DictEntry>();
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const br = line.indexOf('[');
    const word = (br >= 0 ? line.slice(0, br) : line).trim();
    const meta = br >= 0 ? line.slice(br + 1, line.lastIndexOf(']')) : '';
    const tags = meta.split(/[;,]/).map((t) => t.trim());
    // "[P:Noun, Prop]" biçiminde virgülden sonraki etiketler de sözcük türüdür.
    const pos = new Set(tags.map((t) => (t.startsWith('P:') ? t.slice(2).trim() : t)));
    const has = (t: string) => tags.some((x) => x === t || x === `A:${t}`);

    // 2. özel isim, kısaltma, noktalama
    if (pos.has('Prop') || pos.has('Abbrv') || pos.has('Punc')) continue;
    // 3. çok kelimeli maddeler ve birleşik yazımlar
    if (/\s/.test(word) || has('CompoundP3sg') || tags.some((t) => t.startsWith('Roots:'))) continue;
    // 1. büyük harfle yazılmış (özel isim) maddeler; sonra 29 harf kontrolü
    const upper = toUpperTr(word);
    if (upper !== word && toUpperTr(word.charAt(0)) === word.charAt(0)) continue;
    if (!isTrWord(upper)) continue;
    const len = letters(upper).length;
    if (len < 4 || len > 6) continue;
    // 4. ikilemeler ve ünlemler cevap olamaz
    const answerOk = !pos.has('Dup') && !pos.has('Interj');
    const prev = out.get(upper);
    out.set(upper, { word: upper, answerOk: (prev?.answerOk ?? false) || answerOk });
  }
  return [...out.values()];
}

export function parseFrequencies(text: string): Map<string, number> {
  const freq = new Map<string, number>();
  for (const line of text.split('\n')) {
    const [w, n] = line.trim().split(/\s+/);
    if (!w || !n) continue;
    const up = toUpperTr(w);
    if (!isTrWord(up)) continue;
    freq.set(up, (freq.get(up) ?? 0) + Number(n));
  }
  return freq;
}

export function parseBlocklist(text: string): Set<string> {
  return new Set(
    text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .map(toUpperTr),
  );
}

export type BuildResult = {
  answers: Pools;
  allowed: Pools;
  report: {
    length: number;
    answers: number;
    allowed: number;
    infinitives: number;
    infinitiveRatio: number;
    infinitivesMovedToAllowedOnly: number;
  }[];
  blockedAnswers: string[];
  blockedAllowed: string[];
};

export function buildPools(dictText: string, freqText: string, blockText: string): BuildResult {
  const entries = parseDictionary(dictText);
  const freq = parseFrequencies(freqText);
  const block = parseBlocklist(blockText);
  const blockedAnswers = new Set<string>();
  const blockedAllowed = new Set<string>();

  const answers: Pools = {};
  const allowed: Pools = {};
  const report: BuildResult['report'] = [];

  for (const len of LENGTHS) {
    const allowedSet = new Set<string>();
    for (const e of entries) if (letters(e.word).length === len) allowedSet.add(e.word);
    for (const [w, n] of freq) if (n >= ALLOWED_MIN_FREQ && letters(w).length === len) allowedSet.add(w);
    for (const w of [...allowedSet]) if (block.has(w)) { allowedSet.delete(w); blockedAllowed.add(w); }

    let candidates = entries
      .filter((e) => e.answerOk && letters(e.word).length === len && (freq.get(e.word) ?? 0) >= ANSWER_MIN_FREQ)
      .map((e) => e.word);
    candidates = candidates.filter((w) => {
      if (block.has(w)) { blockedAnswers.add(w); return false; }
      return true;
    });

    // Mastar üst sınırı: inf / (nonInf + inf) <= oran  →  inf <= oran/(1-oran) × nonInf
    const nonInf = candidates.filter((w) => !isInfinitive(w));
    const inf = candidates
      .filter(isInfinitive)
      .sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0) || compareTr(a, b));
    const maxInf = Math.floor((MAX_INFINITIVE_RATIO / (1 - MAX_INFINITIVE_RATIO)) * nonInf.length);
    const keptInf = inf.slice(0, maxInf);
    const list = [...nonInf, ...keptInf].sort(compareTr);

    for (const w of list) {
      if (!allowedSet.has(w)) throw new Error(`Cevap kabul havuzunda yok: ${w}`);
    }
    if (allowedSet.size < MIN_ALLOWED_PER_LENGTH) {
      throw new Error(`${len} harfli kabul havuzu çok küçük: ${allowedSet.size} < ${MIN_ALLOWED_PER_LENGTH}`);
    }

    answers[len] = list;
    allowed[len] = [...allowedSet].sort(compareTr);
    report.push({
      length: len,
      answers: list.length,
      allowed: allowedSet.size,
      infinitives: keptInf.length,
      infinitiveRatio: list.length ? keptInf.length / list.length : 0,
      infinitivesMovedToAllowedOnly: inf.length - keptInf.length,
    });
  }
  return {
    answers,
    allowed,
    report,
    blockedAnswers: [...blockedAnswers].sort(compareTr),
    blockedAllowed: [...blockedAllowed].sort(compareTr),
  };
}

/** Diziyi satır başına bir uzunluk olacak şekilde yazar (diff okunur, dosya küçük kalır). */
export function serializePools(p: Pools): string {
  const parts = LENGTHS.map((l) => `"${l}":${JSON.stringify(p[l] ?? [])}`);
  return `{\n${parts.join(',\n')}\n}\n`;
}

async function main() {
  const dict = await source('dict');
  const freqText = await source('freq');
  const block = readFileSync(join(OUT_DIR, 'blocklist.txt'), 'utf8');
  const r = buildPools(dict, freqText, block);

  const answersJson = serializePools(r.answers);
  const allowedJson = serializePools(r.allowed);
  writeFileSync(join(OUT_DIR, 'answers.json'), answersJson);
  writeFileSync(join(OUT_DIR, 'allowed.json'), allowedJson);

  console.log('\nUzunluk | Cevap | Kabul  | Mastar (oran) | Sınır yüzünden yalnız kabulde');
  for (const x of r.report) {
    console.log(
      `   ${x.length}    | ${String(x.answers).padStart(5)} | ${String(x.allowed).padStart(6)} | ` +
        `${String(x.infinitives).padStart(3)} (%${(x.infinitiveRatio * 100).toFixed(1)})   | ${x.infinitivesMovedToAllowedOnly}`,
    );
  }
  const tot = (k: 'answers' | 'allowed') => r.report.reduce((s, x) => s + x[k], 0);
  console.log(`Toplam  | ${String(tot('answers')).padStart(5)} | ${String(tot('allowed')).padStart(6)} |`);
  console.log(`\nBlocklist cevaptan düşürdü (${r.blockedAnswers.length}): ${r.blockedAnswers.join(', ') || '—'}`);
  console.log(`Blocklist kabulden düşürdü (${r.blockedAllowed.length}): ${r.blockedAllowed.join(', ') || '—'}`);
  const sha = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
  const shaAnswers = sha(answersJson);
  const shaAllowed = sha(allowedJson);
  console.log(`\nsha256 answers.json: ${shaAnswers}`);
  console.log(`sha256 allowed.json: ${shaAllowed}`);

  // Sürüm: içerik değiştiyse bir artar. Gömülü ve yayınlanan liste aynı sürüm numarasını taşır.
  const versionPath = join(OUT_DIR, 'version.json');
  const prev = JSON.parse(readFileSync(versionPath, 'utf8')) as {
    version: number;
    updatedAt: string;
    sha256?: { answers: string; allowed: string };
  };
  let { version, updatedAt } = prev;
  const changed = !prev.sha256 || prev.sha256.answers !== shaAnswers || prev.sha256.allowed !== shaAllowed;
  if (changed && prev.sha256) {
    version += 1;
    const d = new Date();
    updatedAt = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const sha256 = { answers: shaAnswers, allowed: shaAllowed };
  writeFileSync(versionPath, JSON.stringify({ version, updatedAt, sha256 }, null, 2) + '\n');
  mkdirSync(ONLINE_DIR, { recursive: true });
  writeFileSync(join(ONLINE_DIR, 'answers.json'), answersJson);
  writeFileSync(join(ONLINE_DIR, 'allowed.json'), allowedJson);
  const manifest = {
    version,
    updatedAt,
    answersUrl: `${PUBLISH_BASE_URL}/answers.json`,
    allowedUrl: `${PUBLISH_BASE_URL}/allowed.json`,
    sha256,
  };
  writeFileSync(join(ONLINE_DIR, 'version.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Liste sürümü: ${version} (${updatedAt})${changed && prev.sha256 ? ' — içerik değişti, sürüm artırıldı' : ''}`);
  console.log(`Yayın dosyaları: online/wordlist/ → ${PUBLISH_BASE_URL}`);
  console.log(`Boyut: answers ${(answersJson.length / 1024).toFixed(0)} KB, allowed ${(allowedJson.length / 1024).toFixed(0)} KB`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(`HATA: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
