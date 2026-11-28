/** Uzaktan gelen listelerin saf (I/O'suz) doğrulaması. Bir satır bile hatalıysa tamamı reddedilir. */
import { ROUND_LENGTHS } from '../game/engine';
import type { Len, Pools } from '../game/types';
import { isTrWord } from './normalize';
import { sha256Hex } from './sha256';

export const LENGTHS: readonly Len[] = [4, 5, 6];
export const MIN_REMOTE_ANSWERS = 30;
export const MIN_REMOTE_ALLOWED = 500;

export type Result<T> = { ok: true; value: T } | { ok: false; reason: string };

/** { "4": [...], "5": [...], "6": [...] } biçimini ve her kelimeyi doğrular. */
export function parsePools(text: string, minPerLength = 1): Result<Pools> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'JSON ayrıştırılamadı' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, reason: 'Nesne bekleniyordu' };
  const obj = data as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  if (keys.join(',') !== '4,5,6') return { ok: false, reason: `Beklenmeyen anahtarlar: ${keys.join(',')}` };
  const pools = {} as Pools;
  for (const len of LENGTHS) {
    const arr = obj[String(len)];
    if (!Array.isArray(arr)) return { ok: false, reason: `${len}: dizi değil` };
    if (arr.length < minPerLength) return { ok: false, reason: `${len}: çok az kelime (${arr.length})` };
    for (const w of arr) {
      if (typeof w !== 'string' || !isTrWord(w, len)) {
        return { ok: false, reason: `${len}: geçersiz satır ${JSON.stringify(w)}` };
      }
    }
    pools[len] = arr as string[];
  }
  return { ok: true, value: pools };
}

export type RemoteManifest = {
  version: number;
  updatedAt: string;
  answersUrl: string;
  allowedUrl: string;
  sha256: { answers: string; allowed: string };
};

export function parseManifest(text: string): Result<RemoteManifest> {
  try {
    const m = JSON.parse(text) as Partial<RemoteManifest>;
    if (
      typeof m.version === 'number' &&
      Number.isInteger(m.version) &&
      typeof m.updatedAt === 'string' &&
      typeof m.answersUrl === 'string' &&
      typeof m.allowedUrl === 'string' &&
      m.sha256 &&
      typeof m.sha256.answers === 'string' &&
      typeof m.sha256.allowed === 'string'
    ) {
      return { ok: true, value: m as RemoteManifest };
    }
  } catch {
    /* aşağıda reddedilir */
  }
  return { ok: false, reason: 'version.json geçersiz' };
}

export type Wordlist = { version: number; updatedAt: string; answers: Pools; allowed: Pools };

/** İndirilen iki dosyayı sha256, biçim, uzunluk, karakter ve alt küme kurallarıyla doğrular. */
export function validateRemoteWordlist(
  manifest: RemoteManifest,
  answersText: string,
  allowedText: string,
): Result<Wordlist> {
  if (sha256Hex(answersText) !== manifest.sha256.answers.trim()) return { ok: false, reason: 'answers sha256 uyuşmuyor' };
  if (sha256Hex(allowedText) !== manifest.sha256.allowed.trim()) return { ok: false, reason: 'allowed sha256 uyuşmuyor' };
  const answers = parsePools(answersText, MIN_REMOTE_ANSWERS);
  if (!answers.ok) return { ok: false, reason: `answers: ${answers.reason}` };
  const allowed = parsePools(allowedText, MIN_REMOTE_ALLOWED);
  if (!allowed.ok) return { ok: false, reason: `allowed: ${allowed.reason}` };
  for (const len of LENGTHS) {
    const set = new Set(allowed.value[len]);
    const missing = answers.value[len].find((w) => !set.has(w));
    if (missing) return { ok: false, reason: `cevap kabul havuzunda yok: ${missing}` };
  }
  return {
    ok: true,
    value: { version: manifest.version, updatedAt: manifest.updatedAt, answers: answers.value, allowed: allowed.value },
  };
}

export type DailyPayload = { date: string; listVersion: number; words: string[] };

/** /daily/<tarih>.json içeriğini doğrular; dönüş 9 kelime, 4→6 sıralı. */
export function parseDaily(text: string, date: string): Result<DailyPayload> {
  try {
    const d = JSON.parse(text) as { date?: unknown; listVersion?: unknown; words?: Record<string, unknown> };
    if (d.date !== date) return { ok: false, reason: 'tarih uyuşmuyor' };
    if (!d.words || typeof d.words !== 'object') return { ok: false, reason: 'words yok' };
    const out: string[] = [];
    for (const len of LENGTHS) {
      const arr = d.words[String(len)];
      const need = ROUND_LENGTHS.filter((l) => l === len).length;
      if (!Array.isArray(arr) || arr.length !== need) return { ok: false, reason: `${len}: ${need} kelime bekleniyordu` };
      for (const w of arr) {
        if (typeof w !== 'string' || !isTrWord(w, len)) return { ok: false, reason: `geçersiz kelime ${JSON.stringify(w)}` };
        out.push(w);
      }
    }
    if (new Set(out).size !== out.length) return { ok: false, reason: 'tekrarlanan kelime' };
    const listVersion = typeof d.listVersion === 'number' ? d.listVersion : 0;
    return { ok: true, value: { date, listVersion, words: out } };
  } catch {
    return { ok: false, reason: 'JSON ayrıştırılamadı' };
  }
}
