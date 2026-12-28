import { describe, expect, it } from 'vitest';
import { cutText, largestScale, visibleAmount } from './chart';

// O formatador separa "R$" do número com espaço que não quebra.
const plain = (text: string) => text.replaceAll('\u00a0', ' ');

describe('visibleAmount', () => {
  it('encurta só em tela estreita', () => {
    expect(plain(visibleAmount(123456, false))).toBe('R$ 1.234,56');
    expect(plain(visibleAmount(123456, true))).toBe('R$ 1,2 mil');
    expect(plain(visibleAmount(100, true))).toBe('R$ 1');
  });

  it('não arredonda para zero um valor abaixo de R$ 1', () => {
    expect(plain(visibleAmount(99, true))).toBe('R$ 0,99');
    expect(plain(visibleAmount(4, true))).toBe('R$ 0,04');
  });
});

describe('cutText', () => {
  it('corta com reticências só o que não cabe', () => {
    expect(cutText('Mercado', 7)).toBe('Mercado');
    expect(cutText('Casa e obra', 6)).toBe('Casa…');
  });
});

describe('largestScale', () => {
  it('acha a maior escala que ainda cabe', () => {
    expect(largestScale({ fits: (scale) => scale * 100 <= 50, ceiling: 2 })).toBeCloseTo(0.5);
  });
});
