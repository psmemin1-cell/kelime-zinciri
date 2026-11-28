import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { useSettingsStore } from '../store/useSettingsStore';
import { palette, type Palette } from './colors';

export function useScheme(): 'light' | 'dark' {
  const sys = useColorScheme();
  const pref = useSettingsStore((s) => s.theme);
  if (pref === 'system') return sys === 'dark' ? 'dark' : 'light';
  return pref;
}

export function useColors(): Palette {
  const scheme = useScheme();
  const cb = useSettingsStore((s) => s.colorBlind);
  return useMemo(() => palette(scheme, cb), [scheme, cb]);
}
