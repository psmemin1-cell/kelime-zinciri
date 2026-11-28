/**
 * Türkçe harf işlemleri — uygulamadaki tek büyük/küçük harf dönüşümü kaynağı.
 *
 * Yerleşik JavaScript dönüşüm metotları Türkçe noktalı/noktasız i harflerini
 * yanlış eşler; yerel ayarlı sürümü de Android'de Hermes ICU desteğine bağlıdır.
 * Bu yüzden dönüşüm elle yazılmış bir tabloyla yapılır (bkz. DECISIONS.md).
 */

export const TR_ALPHABET = [
  'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H', 'I', 'İ', 'J', 'K', 'L', 'M', 'N',
  'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z',
] as const; // 29 harf

export type TrLetter = (typeof TR_ALPHABET)[number];

/** Küçük harfler, TR_ALPHABET ile aynı sırada. */
const TR_LOWER = [
  'a', 'b', 'c', 'ç', 'd', 'e', 'f', 'g', 'ğ', 'h', 'ı', 'i', 'j', 'k', 'l', 'm', 'n',
  'o', 'ö', 'p', 'r', 's', 'ş', 't', 'u', 'ü', 'v', 'y', 'z',
] as const;

const UPPER_OF = new Map<string, string>();
const LOWER_OF = new Map<string, string>();
const INDEX_OF = new Map<string, number>();

TR_ALPHABET.forEach((up, i) => {
  const low = TR_LOWER[i];
  UPPER_OF.set(low, up);
  UPPER_OF.set(up, up);
  LOWER_OF.set(up, low);
  LOWER_OF.set(low, low);
  INDEX_OF.set(up, i);
});

/** Harflere ayırır (kod noktası bazında; İ tek kod noktasıdır). */
export function letters(word: string): string[] {
  return Array.from(word);
}

/** Türkçe kurallarıyla büyük harfe çevirir: i → İ, ı → I. Tablo dışı karakterler olduğu gibi kalır. */
export function toUpperTr(s: string): string {
  let out = '';
  for (const ch of s) out += UPPER_OF.get(ch) ?? ch;
  return out;
}

/** Türkçe kurallarıyla küçük harfe çevirir: İ → i, I → ı. Yalnızca dış servis sorguları için. */
export function toLowerTr(s: string): string {
  let out = '';
  for (const ch of s) out += LOWER_OF.get(ch) ?? ch;
  return out;
}

export function isTrLetter(ch: string): ch is TrLetter {
  return INDEX_OF.has(ch);
}

/** Yalnızca 29 BÜYÜK Türkçe harften oluşuyorsa (ve uzunluk verildiyse tutuyorsa) true. */
export function isTrWord(word: string, length?: number): boolean {
  const ls = letters(word);
  if (ls.length === 0) return false;
  if (length !== undefined && ls.length !== length) return false;
  return ls.every(isTrLetter);
}

/** Alfabe indeksi (bilinmeyen karakter için 99). */
export function letterIndex(ch: string): number {
  return INDEX_OF.get(ch) ?? 99;
}

/** localeCompare yerine deterministik Türkçe sıralama. */
export function compareTr(a: string, b: string): number {
  const la = letters(a);
  const lb = letters(b);
  const n = Math.min(la.length, lb.length);
  for (let i = 0; i < n; i++) {
    const d = letterIndex(la[i]) - letterIndex(lb[i]);
    if (d !== 0) return d;
  }
  return la.length - lb.length;
}

export function wordLength(word: string): number {
  return letters(word).length;
}
