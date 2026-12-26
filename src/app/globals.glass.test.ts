import { readFileSync } from 'node:fs';
import path from 'node:path';
import { alpha, composite, contrast, hsl, themeBlock } from '@/test/color.util';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, '..', file), 'utf8');
const css = read('app/globals.css');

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

it.each(['components/motions/fade.tsx', 'components/layout/header.tsx'])(
  '%s lets the glow show through',
  (file) => {
    expect(read(file)).not.toMatch(/\bbg-background(?![/\w-])/);
  }
);
