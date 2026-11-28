/**
 * "Anlamını gör": TDK Güncel Türkçe Sözlük'e tek kelimelik sorgu. Sonuç cihazda önbelleklenir.
 * Toplu çekme, önceden indirme veya anlamları gömme yoktur.
 */
import * as Network from 'expo-network';

import { KEYS } from '../store/migrate';
import { loadJSON, saveJSON } from '../store/persist';
import { fetchText } from './io';
import { toLowerTr } from './normalize';

export const MEANING_SOURCE = 'Kaynak: TDK Güncel Türkçe Sözlük';

export type Meaning = { found: boolean; senses: { text: string; tag?: string }[]; fetchedAt: number };

type TdkSense = { anlam?: string; ozelliklerListe?: { tam_adi?: string }[] };
type TdkEntry = { madde?: string; anlamlarListe?: TdkSense[] };

export function parseTdk(text: string): Meaning {
  const now = Date.now();
  try {
    const data = JSON.parse(text) as TdkEntry[] | { error?: string };
    if (!Array.isArray(data)) return { found: false, senses: [], fetchedAt: now };
    const senses = data
      .flatMap((e) => e.anlamlarListe ?? [])
      .filter((s) => typeof s.anlam === 'string' && s.anlam.trim())
      .slice(0, 6)
      .map((s) => ({
        text: s.anlam!.trim(),
        tag: s.ozelliklerListe?.map((o) => o.tam_adi).filter(Boolean).join(', ') || undefined,
      }));
    return { found: senses.length > 0, senses, fetchedAt: now };
  } catch {
    return { found: false, senses: [], fetchedAt: now };
  }
}

export async function cachedMeaning(word: string): Promise<Meaning | null> {
  const m = await loadJSON<Meaning>(KEYS.meaning(word));
  return m && Array.isArray(m.senses) ? m : null;
}

export async function isOnline(): Promise<boolean> {
  try {
    const s = await Network.getNetworkStateAsync();
    return !!s.isConnected && s.isInternetReachable !== false;
  } catch {
    return false;
  }
}

/** Önbellekte yoksa tek kelimelik istek atar. Hata halinde null. */
export async function getMeaning(word: string): Promise<Meaning | null> {
  const cached = await cachedMeaning(word);
  if (cached) return cached;
  try {
    const url = `https://sozluk.gov.tr/gts?ara=${encodeURIComponent(toLowerTr(word))}`;
    const m = parseTdk(await fetchText(url, 6000));
    await saveJSON(KEYS.meaning(word), m);
    return m;
  } catch {
    return null;
  }
}
