import type { Rgb } from '@/types/app.type';

export const themeBlock = (css: string, selector: ':root' | '.dark') => {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf('\n  }', start));
};

const channels = (block: string, token: string) => {
  const match = block.match(
    new RegExp(`--${token}:\\s*([\\d.]+) ([\\d.]+)% ([\\d.]+)%(?:\\s*/\\s*([\\d.]+))?`)
  );
  if (!match) throw new Error(`token ausente: ${token}`);
  return match;
};

export const hsl = (block: string, token: string): Rgb => {
  const match = channels(block, token);
  const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100];
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0) * 255, channel(8) * 255, channel(4) * 255];
};

export const alpha = (block: string, token: string) => {
  const value = channels(block, token)[4];
  if (value === undefined) return 1;
  return Number(value);
};

export const composite = (top: Rgb, opacity: number, bottom: Rgb): Rgb =>
  top.map((value, index) => value * opacity + bottom[index]! * (1 - opacity)) as Rgb;

const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a: Rgb, b: Rgb) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};

const hex = (block: string, token: string): Rgb => {
  const match = block.match(new RegExp(`--${token}:\\s*#([\\da-f]{2})([\\da-f]{2})([\\da-f]{2})`));
  if (!match) throw new Error(`token ausente: ${token}`);
  return [parseInt(match[1]!, 16), parseInt(match[2]!, 16), parseInt(match[3]!, 16)];
};

// Cor como o app escreve: var(--x) aponta para um token em hex, hsl(var(--x)) para um em hsl.
export const cssColor = (block: string, value: string): Rgb => {
  const token = value.match(/var\(--([\w-]+)\)/)![1]!;
  if (value.startsWith('hsl(')) return hsl(block, token);
  return hex(block, token);
};
