import { create } from 'zustand';

import type { Mode } from '../game/types';
import { KEYS } from './migrate';
import { loadJSON, saveJSON } from './persist';

export type ThemePref = 'system' | 'light' | 'dark';

export type Settings = {
  mode: Mode;
  colorBlind: boolean;
  haptics: boolean;
  theme: ThemePref;
};

export const DEFAULT_SETTINGS: Settings = { mode: 'untimed', colorBlind: false, haptics: true, theme: 'system' };

type SettingsStore = Settings & {
  loaded: boolean;
  load: () => Promise<void>;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
};

const MODES: Mode[] = ['untimed', 'relaxed', 'hard'];
const THEMES: ThemePref[] = ['system', 'light', 'dark'];

function sanitize(raw: Partial<Settings> | null): Settings {
  const s = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return s;
  if (MODES.includes(raw.mode as Mode)) s.mode = raw.mode as Mode;
  if (typeof raw.colorBlind === 'boolean') s.colorBlind = raw.colorBlind;
  if (typeof raw.haptics === 'boolean') s.haptics = raw.haptics;
  if (THEMES.includes(raw.theme as ThemePref)) s.theme = raw.theme as ThemePref;
  return s;
}

const pick = (s: SettingsStore): Settings => ({ mode: s.mode, colorBlind: s.colorBlind, haptics: s.haptics, theme: s.theme });

export const useSettingsStore = create<SettingsStore>()((set, get) => ({
  ...DEFAULT_SETTINGS,
  loaded: false,
  async load() {
    const raw = await loadJSON<Partial<Settings>>(KEYS.settings);
    set({ ...sanitize(raw), loaded: true });
  },
  update(patch) {
    set(patch);
    void saveJSON(KEYS.settings, pick(get()));
  },
  reset() {
    set({ ...DEFAULT_SETTINGS });
  },
}));
