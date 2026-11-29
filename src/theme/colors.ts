/**
 * Tüm renkler burada. Bileşenler sabit renk kodu yazmaz, `useColors()` ile alır.
 * Kutu/harf kontrastları WCAG AA (≥ 4.5:1) için tests/contrast.test.ts ile doğrulanır.
 */
import type { Mark } from '../game/types';

export type Palette = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkMuted: string;
  border: string;
  borderStrong: string;
  accent: string;
  onAccent: string;
  danger: string;
  chainIdle: string;
  overlay: string;
  shadow: string;
  timerTrack: string;
  timerFill: string;
  timerWarn: string;
  key: string;
  keyInk: string;
  /** Tuşun alt gölgesi (basılabilir görünüm). */
  keyEdge: string;
  /** Kelimede olmadığı anlaşılan harf: tuş silikleşir, arka plana karışır. */
  keyAbsent: string;
  keyAbsentInk: string;
  tileEmpty: string;
  tileInk: string;
  toastBg: string;
  toastInk: string;
  /** Tahta ve klavyede işaret renkleri: [zemin, harf]. */
  mark: Record<Mark, { bg: string; ink: string }>;
};

const MARKS_LIGHT: Palette['mark'] = {
  green: { bg: '#1D7148', ink: '#FFFFFF' },
  yellow: { bg: '#D9A520', ink: '#1C1A17' },
  gray: { bg: '#6A6761', ink: '#FFFFFF' },
};
const MARKS_DARK: Palette['mark'] = {
  green: { bg: '#23804F', ink: '#FFFFFF' },
  yellow: { bg: '#D6A32A', ink: '#15130F' },
  gray: { bg: '#3B3F44', ink: '#F3EFE7' },
};
/** Renk körlüğü modu: yeşil → mavi, sarı → turuncu. */
const MARKS_CB_LIGHT: Palette['mark'] = {
  green: { bg: '#1F5FAD', ink: '#FFFFFF' },
  yellow: { bg: '#EE8A2E', ink: '#1C1A17' },
  gray: MARKS_LIGHT.gray,
};
const MARKS_CB_DARK: Palette['mark'] = {
  green: { bg: '#2A6BC0', ink: '#FFFFFF' },
  yellow: { bg: '#E8862C', ink: '#15130F' },
  gray: MARKS_DARK.gray,
};

const LIGHT: Omit<Palette, 'mark'> = {
  bg: '#F4EFE6',
  surface: '#FFFDF8',
  surfaceAlt: '#EAE3D6',
  ink: '#1C1A17',
  inkMuted: '#5F5A52',
  border: '#D3CABA',
  borderStrong: '#8C8477',
  accent: '#123B3F',
  onAccent: '#F4EFE6',
  danger: '#B3261E',
  chainIdle: '#CFC5B3',
  overlay: '#1C1A1799',
  shadow: '#000000',
  timerTrack: '#E2DACB',
  timerFill: '#123B3F',
  timerWarn: '#C62828',
  key: '#D9CFBD',
  keyInk: '#1C1A17',
  keyEdge: '#B8AD99',
  keyAbsent: '#EEE9E0',
  keyAbsentInk: '#B5AEA2',
  tileEmpty: '#FFFDF8',
  tileInk: '#1C1A17',
  toastBg: '#1C1A17',
  toastInk: '#F4EFE6',
};

const DARK: Omit<Palette, 'mark'> = {
  bg: '#111517',
  surface: '#1A1F22',
  surfaceAlt: '#232A2E',
  ink: '#F3EFE7',
  inkMuted: '#A9A397',
  border: '#343B40',
  borderStrong: '#6B7379',
  accent: '#7FC8BE',
  onAccent: '#0C1F21',
  danger: '#F28B82',
  chainIdle: '#343B40',
  overlay: '#000000AA',
  shadow: '#000000',
  timerTrack: '#2A3236',
  timerFill: '#7FC8BE',
  timerWarn: '#FF6B5E',
  key: '#414B51',
  keyInk: '#F3EFE7',
  keyEdge: '#2A3135',
  keyAbsent: '#161A1C',
  keyAbsentInk: '#4E565C',
  tileEmpty: '#151A1C',
  tileInk: '#F3EFE7',
  toastBg: '#F3EFE7',
  toastInk: '#111517',
};

export function palette(scheme: 'light' | 'dark', colorBlind: boolean): Palette {
  if (scheme === 'dark') return { ...DARK, mark: colorBlind ? MARKS_CB_DARK : MARKS_DARK };
  return { ...LIGHT, mark: colorBlind ? MARKS_CB_LIGHT : MARKS_LIGHT };
}

/** WCAG göreli parlaklık kontrastı (test ve geliştirme için). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const h = hex.replace('#', '').slice(0, 6);
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const l = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
