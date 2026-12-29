import { readFileSync } from 'node:fs';
import path from 'node:path';
import { CATEGORY_STYLES, DEFAULT_CATEGORY_STYLE } from '@/constants/category-style.constant';
import { alpha, composite, contrast, cssColor, hsl, themeBlock } from '@/test/color.util';
import { describe, expect, it } from 'vitest';
import { CATEGORY_BLOCK_COLOR_PCTS, CATEGORY_BLOCK_TONES } from './category-blocks.constant';
import { MAX_RANKED_CATEGORIES } from './category-ranking.constant';

const css = readFileSync(path.resolve(import.meta.dirname, '../../app/globals.css'), 'utf8');

const categoryColors = [
  ...new Set([...CATEGORY_STYLES.values(), DEFAULT_CATEGORY_STYLE].map(({ color }) => color)),
];

const opacityOf = (tone: string) => {
  const percent = tone.match(/bg-primary-strong\/(\d+)/);
  if (!percent) return 1;
  return Number(percent[1]) / 100;
};

it('has one shade per block, from the strongest to the weakest', () => {
  const opacities = CATEGORY_BLOCK_TONES.map(opacityOf);

  expect(CATEGORY_BLOCK_TONES).toHaveLength(MAX_RANKED_CATEGORIES + 1);
  expect(CATEGORY_BLOCK_TONES.every((tone) => /\bbg-primary-strong\b/.test(tone))).toBe(true);
  expect(opacities).toEqual([...opacities].sort((a, b) => b - a));
  expect(new Set(opacities).size).toBe(opacities.length);
});

describe.each([
  ['light', ':root'],
  ['dark', '.dark'],
] as const)('category blocks in the %s theme', (_theme, selector) => {
  const block = themeBlock(css, selector);
  const background = hsl(block, 'background');
  const glowing = composite(hsl(block, 'glow'), alpha(block, 'glow'), background);
  const glass = hsl(block, 'glass-bg');
  const glassAlpha = alpha(block, 'glass-bg');
  // O cartão é vidro (com e sem brilho atrás) ou sólido, sem backdrop-filter.
  const surfaces = [
    hsl(block, 'card'),
    composite(glass, glassAlpha, background),
    composite(glass, glassAlpha, glowing),
  ];

  it.each(CATEGORY_BLOCK_TONES)('keeps the text readable on "%s"', (tone) => {
    const text = hsl(block, tone.match(/\btext-([\w-]+)/)![1]!);

    for (const surface of surfaces) {
      const fill = composite(hsl(block, 'primary-strong'), opacityOf(tone), surface);

      expect(contrast(text, fill)).toBeGreaterThanOrEqual(4.5);
    }
  });

  // Blocos na cor da categoria são opacos: a mistura é com o cartão sólido.
  it.each(categoryColors)('keeps the text readable on the seven tones of %s', (color) => {
    for (const percent of CATEGORY_BLOCK_COLOR_PCTS) {
      const fill = composite(cssColor(block, color), percent / 100, hsl(block, 'card'));

      expect(contrast(hsl(block, 'foreground'), fill)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it('has seven category tones, from the strongest to the weakest', () => {
  expect(CATEGORY_BLOCK_COLOR_PCTS).toHaveLength(7);
  expect(new Set(CATEGORY_BLOCK_COLOR_PCTS).size).toBe(7);
  expect(CATEGORY_BLOCK_COLOR_PCTS).toEqual([...CATEGORY_BLOCK_COLOR_PCTS].sort((a, b) => b - a));
});
