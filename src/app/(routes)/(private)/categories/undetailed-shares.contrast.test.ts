import { readFileSync } from 'node:fs';
import path from 'node:path';
import { alpha, composite, contrast, hsl, themeBlock } from '@/test/color.util';
import { describe, expect, it } from 'vitest';
import { STRIPE_PCTS } from './category.constant';

const css = readFileSync(path.resolve(import.meta.dirname, '../../../globals.css'), 'utf8');

describe.each([
  ['light', ':root'],
  ['dark', '.dark'],
] as const)('undetailed striped share in the %s theme', (_theme, selector) => {
  const block = themeBlock(css, selector);
  const background = hsl(block, 'background');
  const glowing = composite(hsl(block, 'glow'), alpha(block, 'glow'), background);
  const glass = hsl(block, 'glass-bg');
  const glassAlpha = alpha(block, 'glass-bg');
  // O cartão é vidro (com e sem brilho atrás) ou sólida, sem backdrop-filter.
  const surfaces = [
    hsl(block, 'card'),
    composite(glass, glassAlpha, background),
    composite(glass, glassAlpha, glowing),
  ];

  it.each(STRIPE_PCTS)('keeps the text readable over the %i%% stripe', (percent) => {
    for (const surface of surfaces) {
      const fill = composite(hsl(block, 'foreground'), percent / 100, surface);

      expect(contrast(hsl(block, 'foreground'), fill)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
