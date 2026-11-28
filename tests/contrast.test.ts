import { describe, expect, it } from 'vitest';

import { contrastRatio, palette } from '../src/theme/colors';

describe('WCAG AA kontrast (≥ 4.5:1)', () => {
  for (const scheme of ['light', 'dark'] as const) {
    for (const cb of [false, true]) {
      const p = palette(scheme, cb);
      it(`${scheme}${cb ? ' + renk körlüğü' : ''}: kutu harfleri`, () => {
        for (const [mark, c] of Object.entries(p.mark)) {
          expect(contrastRatio(c.ink, c.bg), mark).toBeGreaterThanOrEqual(4.5);
        }
        expect(contrastRatio(p.tileInk, p.tileEmpty)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.keyInk, p.key)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.ink, p.bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.inkMuted, p.bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.onAccent, p.accent)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.toastInk, p.toastBg)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
