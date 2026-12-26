import { readFileSync } from 'node:fs';
import path from 'node:path';
import { alpha, composite, contrast, hsl, themeBlock } from '@/test/color.util';
import { compileCss, matching, nest } from '@/test/css.util';
import type { ICompiledRule } from '@/types/app.type';
import { beforeAll, describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, '..', file), 'utf8');
const css = read('app/globals.css');
let rules: ICompiledRule[] = [];

beforeAll(async () => {
  rules = await compileCss(path.resolve(import.meta.dirname, 'globals.css'));
}, 30_000);

describe.each([
  ['light', ':root'],
  ['dark', '.dark'],
] as const)('glass in the %s theme', (_theme, selector) => {
  // Além de foreground e muted-foreground, as outras cores de texto que aparecem nos painéis.
  it.each(['foreground', 'muted-foreground', 'primary-strong', 'income-strong', 'expense-strong'])(
    'keeps %s readable over the glow',
    (text) => {
      const block = themeBlock(css, selector);
      const glowing = composite(hsl(block, 'glow'), alpha(block, 'glow'), hsl(block, 'background'));
      const panel = composite(hsl(block, 'glass-bg'), alpha(block, 'glass-bg'), glowing);

      expect(contrast(hsl(block, text), panel)).toBeGreaterThanOrEqual(4.5);
      // Cabeçalho e textos soltos ficam direto sobre o brilho, sem painel.
      expect(contrast(hsl(block, text), glowing)).toBeGreaterThanOrEqual(4.5);
    }
  );
});

it('is solid without backdrop-filter and with reduced transparency', () => {
  const utility = css.slice(css.indexOf('@utility glass'));

  expect(utility).toMatch(/@supports \(backdrop-filter: blur\(1px\)\)/);
  expect(utility).toMatch(/prefers-reduced-transparency: reduce/);
});

it('blurs only the outer panel', () => {
  expect(css).toMatch(/\.glass \.glass\s*\{[^}]*backdrop-filter: none/);
});

it('keeps a panel inside a dialog solid', () => {
  expect(css).toMatch(/\[role='dialog'\] \.glass\s*\{[^}]*backdrop-filter: none/);
});

it('paints the glow on the body', () => {
  expect(css).toMatch(/body\s*\{[^}]*radial-gradient\([^;]*hsl\(var\(--glow\)\)/);
});

it.each([
  'components/motions/fade.tsx',
  'components/layout/header.tsx',
  'components/layout/loading-screen.tsx',
])('%s lets the glow show through', (file) => {
  expect(read(file)).not.toMatch(/\bbg-background(?![/\w-])/);
});

describe.each([
  ['light', ':root'],
  ['dark', '.dark'],
] as const)('highlight panels over the glow in the %s theme', (theme, selector) => {
  it('have a border that stands out from the brightest background', () => {
    const block = themeBlock(css, selector);
    const glowing = composite(hsl(block, 'glow'), alpha(block, 'glow'), hsl(block, 'background'));
    // A borda é pintada por cima do fundo do próprio painel.
    const edge = composite(
      hsl(block, 'highlight-border'),
      alpha(block, 'highlight-border'),
      hsl(block, 'highlight')
    );

    expect(contrast(edge, glowing)).toBeGreaterThanOrEqual(1.3);
  });

  it.each([
    ['border border-border bg-highlight', 1],
    ['border border-transparent bg-highlight', 0],
    ['border-t border-border bg-highlight', 0],
  ])('"%s" gets the translucent border %i time(s)', (classes, times) => {
    const painted = matching(rules, nest(theme, classes), 'border-color').filter(
      (rule) => rule.declarations['border-color'] === 'hsl(var(--highlight-border))'
    );

    expect(painted).toHaveLength(times);
    // Fora de @layer, senão a utility border-border ganha.
    expect(painted.flatMap((rule) => rule.atRules)).toEqual([]);
  });
});

describe('dividers inside a dark glass panel', () => {
  it.each([
    ['glass', false],
    ['md:glass', true],
  ])('are redrawn by a %s panel', (className, onlyFromMd) => {
    const overrides = matching(rules, nest('dark', className), '--color-border');

    expect(overrides).toHaveLength(1);
    expect(overrides[0]!.declarations).toEqual({
      // --border vale para divide-y e border-t sem cor; --color-border, para border-border.
      '--border': 'var(--glass-divider)',
      '--color-border': 'hsl(var(--border))',
    });
    expect(overrides[0]!.atRules.some((atRule) => atRule.includes('997px'))).toBe(onlyFromMd);
    expect(matching(rules, nest('light', className), '--color-border')).toEqual([]);
  });

  it('are at least as visible as on the solid card', () => {
    const dark = themeBlock(css, '.dark');
    const background = hsl(dark, 'background');
    const glowing = composite(hsl(dark, 'glow'), alpha(dark, 'glow'), background);
    const onSolidCard = contrast(hsl(dark, 'border'), hsl(dark, 'card'));

    for (const under of [background, glowing]) {
      const panel = composite(hsl(dark, 'glass-bg'), alpha(dark, 'glass-bg'), under);
      const divider = composite(hsl(dark, 'glass-divider'), alpha(dark, 'glass-divider'), panel);

      expect(contrast(divider, panel)).toBeGreaterThanOrEqual(onSolidCard);
    }
  });
});

describe('nested glass', () => {
  const resetsOf = (element: Element) =>
    matching(rules, element, 'background-color').filter((rule) =>
      ['transparent', '#0000'].includes(rule.declarations['background-color']!)
    );

  it.each([
    ['glass', 'glass', false],
    ['glass', 'md:glass', true],
    ['md:glass', 'glass', true],
    ['md:glass', 'md:glass', true],
  ])('%s > %s: the inner panel has no background and no shadow', (outer, inner, onlyFromMd) => {
    const resets = resetsOf(nest(outer, inner));

    expect(resets).toHaveLength(1);
    expect(resets[0]!.declarations['box-shadow']).toBe('none');
    // Fora de @layer para ganhar da utility; md:glass só vira painel a partir do md.
    expect(resets[0]!.atRules.map((atRule) => atRule.includes('997px'))).toEqual(
      onlyFromMd ? [true] : []
    );
  });

  it.each(['glass', 'md:glass'])('leaves a %s panel on its own painted', (className) => {
    const resets = resetsOf(nest(className));

    expect(resets).toEqual([]);
  });
});

describe('glass inside a dialog', () => {
  it.each([
    [['glass'], false],
    [['glass', 'glass'], false],
    [['md:glass'], true],
    [['glass', 'md:glass'], true],
  ])('%j ends up solid and without shadow', (classNames, onlyFromMd) => {
    const panel = nest('', ...classNames);
    let dialog: HTMLElement = panel;
    for (let level = 0; level < classNames.length; level += 1) dialog = dialog.parentElement!;
    dialog.setAttribute('role', 'dialog');

    // Fora de @layer e com a mesma especificidade: vence a última, inclusive sobre o reset aninhado.
    const winner = matching(rules, panel, 'background-color')
      .filter((rule) => !rule.atRules.some((atRule) => atRule.startsWith('@layer')))
      .at(-1);

    expect(winner?.declarations).toMatchObject({
      'background-color': 'hsl(var(--card))',
      'box-shadow': 'none',
    });
    expect(winner?.atRules.some((atRule) => atRule.includes('997px'))).toBe(onlyFromMd);
  });
});
