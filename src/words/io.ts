/** Gerçek cihaz G/Ç'si: AsyncStorage + expo-file-system + zaman aşımlı fetch. */
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { storageIO } from '../store/persist';
import type { WordlistIO } from './loader';

export async function fetchText(url: string, timeoutMs: number): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function dir(): Directory {
  const d = new Directory(Paths.document, 'wordlists');
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

export const deviceIO: WordlistIO = {
  getItem: storageIO.getItem,
  setItem: storageIO.setItem,
  async readFile(name) {
    if (Platform.OS === 'web') return null;
    try {
      const f = new File(dir(), name);
      return f.exists ? await f.text() : null;
    } catch {
      return null;
    }
  },
  async writeFile(name, content) {
    if (Platform.OS === 'web') throw new Error('web: dosya sistemi yok');
    const f = new File(dir(), name);
    await f.write(content);
  },
  async deleteFile(name) {
    if (Platform.OS === 'web') return;
    try {
      const f = new File(dir(), name);
      if (f.exists) f.delete();
    } catch {
      /* yok say */
    }
  },
  fetchText,
};
