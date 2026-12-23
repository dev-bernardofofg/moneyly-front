import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Rgb } from '@/types/app.type';
import { describe, expect, it } from 'vitest';

const css = readFileSync(path.resolve(import.meta.dirname, 'globals.css'), 'utf8');

const themeBlock = (selector: ':root' | '.dark') => {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf('\n  }', start));
};

const hsl = (block: string, token: string): Rgb => {
  const match = block.match(new RegExp(`--${token}:\\s*([\\d.]+) ([\\d.]+)% ([\\d.]+)%`));
  if (!match) throw new Error(`token ausente: ${token}`);
  const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100];
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0) * 255, channel(8) * 255, channel(4) * 255];
};

const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};

describe.each([
  ['claro', ':root'],
  ['escuro', '.dark'],
] as const)('contraste no tema %s', (_name, selector) => {
  const block = themeBlock(selector);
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
  const light = themeBlock(':root');

  expect(contrast(hsl(light, 'primary'), hsl(light, 'card'))).toBeLessThan(3);
});
