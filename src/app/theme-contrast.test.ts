import { readFileSync } from 'node:fs';
import path from 'node:path';
import { CELL_LEVEL_STYLES } from '@/app/(routes)/(private)/dashboard/period-calendar.constant';
import { CHART_BAR } from '@/app/(routes)/(private)/overtime/overtime.constant';
import { composite, contrast, hsl, themeBlock } from '@/test/color.util';
import { describe, expect, it } from 'vitest';

const css = readFileSync(path.resolve(import.meta.dirname, 'globals.css'), 'utf8');

describe.each([
  ['claro', ':root'],
  ['escuro', '.dark'],
] as const)('contraste no tema %s', (_name, selector) => {
  const block = themeBlock(css, selector);
  const card = hsl(block, 'card');
  const background = hsl(block, 'background');
  const highlight = hsl(block, 'highlight');

  it.each(['income-strong', 'expense-strong'])('%s passa em texto pequeno', (token) => {
    const text = hsl(block, token);

    expect(contrast(text, card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, highlight)).toBeGreaterThanOrEqual(4.5);
  });

  it('o texto principal e o secundário passam sobre card, fundo e bloco de destaque', () => {
    const foreground = hsl(block, 'foreground');
    const muted = hsl(block, 'muted-foreground');

    for (const surface of [card, background, highlight]) {
      expect(contrast(foreground, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(muted, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('muted text passes on the empty calendar day', () => {
    const muted = hsl(block, 'muted-foreground');
    const emptyDay = composite(hsl(block, 'foreground'), 0.05, card);

    expect(contrast(muted, emptyDay)).toBeGreaterThanOrEqual(4.5);
    // A linha da média do gráfico de ritmo é um traço (WCAG 1.4.11).
    expect(contrast(muted, card)).toBeGreaterThanOrEqual(3);
  });

  it('the calendar day levels keep the day number legible', () => {
    // Trava a rampa: mudou a classe, os pares medidos aqui mudam junto.
    expect(CELL_LEVEL_STYLES.slice(1)).toEqual([
      'bg-primary-strong/14 text-muted-foreground',
      'bg-primary-strong/34 text-foreground',
      'bg-primary-strong text-background',
    ]);
    const strong = hsl(block, 'primary-strong');
    const pairs = [
      [hsl(block, 'muted-foreground'), composite(strong, 0.14, card)],
      [hsl(block, 'foreground'), composite(strong, 0.34, card)],
      [background, strong],
    ] as const;

    for (const [text, surface] of pairs) {
      expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('an unselected chart bar passes 3:1 on the card (WCAG 1.4.11)', () => {
    const bar = composite(hsl(block, 'primary-strong'), CHART_BAR.opacity, card);

    expect(contrast(bar, card)).toBeGreaterThanOrEqual(3);
  });

  it('a marca em texto (primary-strong) passa sobre card, fundo e bloco de destaque', () => {
    const strong = hsl(block, 'primary-strong');

    for (const surface of [card, background, highlight]) {
      expect(contrast(strong, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('o texto sobre o preenchimento lima passa', () => {
    expect(
      contrast(hsl(block, 'primary-foreground'), hsl(block, 'primary'))
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('o texto sobre o botão destrutivo cheio passa', () => {
    expect(
      contrast(hsl(block, 'destructive-foreground'), hsl(block, 'destructive'))
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('os tokens derivados (muted, popover, sidebar) mantêm o texto legível', () => {
    const muted = hsl(block, 'muted');
    const popover = hsl(block, 'popover');
    const sidebar = hsl(block, 'sidebar-background');

    expect(contrast(hsl(block, 'foreground'), muted)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hsl(block, 'muted-foreground'), muted)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hsl(block, 'primary-strong'), muted)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hsl(block, 'popover-foreground'), popover)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hsl(block, 'muted-foreground'), popover)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hsl(block, 'sidebar-foreground'), sidebar)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hsl(block, 'primary-strong'), sidebar)).toBeGreaterThanOrEqual(4.5);
  });

  it('the field border passes 3:1 (WCAG 1.4.11) on background, card and popover', () => {
    const input = hsl(block, 'input');

    for (const surface of [background, card, hsl(block, 'popover')]) {
      expect(contrast(input, surface)).toBeGreaterThanOrEqual(3);
    }
  });

  it('o anel de foco passa 3:1 sobre card e fundo', () => {
    const ring = hsl(block, 'ring');

    expect(contrast(ring, card)).toBeGreaterThanOrEqual(3);
    expect(contrast(ring, background)).toBeGreaterThanOrEqual(3);
  });
});

it('o lima como texto ou foco reprova sobre o card claro (por isso existe o primary-strong)', () => {
  const light = themeBlock(css, ':root');

  expect(contrast(hsl(light, 'primary'), hsl(light, 'card'))).toBeLessThan(3);
});

it('a miniatura clara recebe os tokens claros mesmo com a página escura', () => {
  expect(css).toMatch(/\.theme-light,\s*:root \{/);
});
