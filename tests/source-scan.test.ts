import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const DIRS = ['app', 'src', 'scripts'];

function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'sources' || name === 'node_modules') continue;
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (/\.(ts|tsx|js|mjs)$/.test(name)) out.push(p);
  }
  return out;
}

describe('kaynak kod taraması', () => {
  const all = DIRS.flatMap((d) => files(join(ROOT, d)));

  it('yerleşik büyük/küçük harf dönüşümleri kullanılmıyor', () => {
    const banned = /\.(toLowerCase|toUpperCase|toLocaleUpperCase|toLocaleLowerCase)\s*\(/;
    const hits = all.filter((f) => banned.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('TextInput kullanılmıyor (cihaz klavyesi hiç açılmaz)', () => {
    const hits = all.filter((f) => /\bTextInput\b/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('bileşenlerde sabit renk kodu yok (renkler theme/colors.ts içinde)', () => {
    const ui = all.filter((f) => !f.endsWith(join('theme', 'colors.ts')) && /(app|ui)[\\/]/.test(f));
    const hits = ui.filter((f) => /['"]#[0-9a-fA-F]{3,8}['"]|rgba?\(/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('localeCompare kullanılmıyor', () => {
    const hits = all.filter((f) => /\.localeCompare\(/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
