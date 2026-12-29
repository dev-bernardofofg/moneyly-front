import { readFileSync } from 'node:fs';
import path from 'node:path';
import { CATEGORY_STYLES, DEFAULT_CATEGORY_STYLE } from '@/constants/category-style.constant';
import { alpha, composite, contrast, cssColor, hsl, themeBlock } from '@/test/color.util';
import { describe, expect, it } from 'vitest';
import { segmentFill } from './category-strip.helpers';
import { SEGMENT_FILL_PCT, STRIPE_PCTS } from './category.constant';

const css = readFileSync(path.resolve(import.meta.dirname, '../../../globals.css'), 'utf8');

// As categorias e a neutra, que também pinta "Ocultas".
const colors = [
  ...new Set([...CATEGORY_STYLES.values(), DEFAULT_CATEGORY_STYLE].map(({ color }) => color)),
];

it('mixes the category colour with what is behind the segment', () => {
  expect(segmentFill('var(--series-1)')).toBe(
    `color-mix(in srgb, var(--series-1) ${SEGMENT_FILL_PCT}%, transparent)`
  );
});

describe.each([
  ['light', ':root'],
  ['dark', '.dark'],
] as const)('strip segments in the %s theme', (_theme, selector) => {
  const block = themeBlock(css, selector);
  const background = hsl(block, 'background');
  const glowing = composite(hsl(block, 'glow'), alpha(block, 'glow'), background);
  const glass = hsl(block, 'glass-bg');
  const glassAlpha = alpha(block, 'glass-bg');
  // A faixa é vidro (com e sem brilho atrás) ou sólida, sem backdrop-filter.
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

  it.each(colors)('keeps the text readable over %s', (color) => {
    for (const surface of surfaces) {
      const fill = composite(cssColor(block, color), SEGMENT_FILL_PCT / 100, surface);

      expect(contrast(hsl(block, 'foreground'), fill)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
