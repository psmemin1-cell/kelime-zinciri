/** AsyncStorage kalıcı katmanı. Her okuma hata toleranslıdır: bozuk kayıt atılır, uygulama çökmez. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyStats, sanitizeStats, type Stats } from '../game/stats';
import type { Run } from '../game/types';
import { expiredDailyKeys, KEYS, migrate, safeParse, sanitizeRun, SCHEMA_VERSION, type KV } from './migrate';

async function get(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function set(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    /* depolama dolu/erişilemez: oyun bellekte sürer */
  }
}

async function remove(keys: string[]): Promise<void> {
  if (!keys.length) return;
  try {
    await AsyncStorage.multiRemove(keys);
  } catch {
    /* yok say */
  }
}

/** Şema sürümünü kontrol eder, gerekirse geçiş yapar ve 30 günden eski günlük turları siler. */
export async function initStorage(today: string): Promise<void> {
  let keys: readonly string[] = [];
  try {
    keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('wz:'));
  } catch {
    return;
  }
  const from = Number(await get(KEYS.schemaVersion)) || 0;
  if (from < SCHEMA_VERSION) {
    try {
      const pairs = await AsyncStorage.multiGet(keys);
      const kv: KV = new Map(pairs.filter((p): p is [string, string] => p[1] !== null));
      const before = new Map(kv);
      const after = migrate(kv, from);
      const changed = [...after].filter(([k, v]) => before.get(k) !== v);
      if (changed.length) await AsyncStorage.multiSet(changed);
    } catch {
      /* geçiş başarısızsa veriye dokunma */
    }
    await set(KEYS.schemaVersion, String(SCHEMA_VERSION));
  }
  await remove(expiredDailyKeys(keys, today));
}

export async function loadRun(key: string): Promise<Run | null> {
  const raw = await get(key);
  if (raw === null) return null;
  const run = sanitizeRun(safeParse(raw));
  if (!run) await remove([key]); // bozuk kayıt: yalnız o kayıt atılır
  return run;
}

export function runKey(run: Pick<Run, 'kind' | 'date'>): string {
  return run.kind === 'daily' ? KEYS.daily(run.date) : KEYS.free;
}

/** Her tahminden hemen sonra çağrılır. */
export function saveRun(run: Run): Promise<void> {
  return set(runKey(run), JSON.stringify(run));
}

export const loadDailyRun = (date: string) => loadRun(KEYS.daily(date));
export const loadFreeRun = () => loadRun(KEYS.free);
export const clearFreeRun = () => remove([KEYS.free]);

export async function loadStats(): Promise<Stats> {
  const raw = await get(KEYS.stats);
  return raw === null ? emptyStats() : sanitizeStats(safeParse(raw));
}

export const saveStats = (s: Stats) => set(KEYS.stats, JSON.stringify(s));

export async function loadJSON<T>(key: string): Promise<T | null> {
  return safeParse(await get(key)) as T | null;
}

export const saveJSON = (key: string, value: unknown) => set(key, JSON.stringify(value));

/** Ayarlardaki "Verileri sıfırla": turlar, istatistik, ayarlar ve anlam önbelleği silinir. */
export async function resetAllData(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(
      (k) => k.startsWith('wz:') && k !== KEYS.wordlist && k !== KEYS.schemaVersion,
    );
    await remove(keys);
  } catch {
    /* yok say */
  }
}

export const storageIO = { getItem: get, setItem: set };
