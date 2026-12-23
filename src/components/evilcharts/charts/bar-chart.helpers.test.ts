import { describe, expect, it } from 'vitest';
import { barHeightOf, barXOf } from './bar-chart.helpers';

const base = { x: 100, width: 20, groupBarGap: 4, barIndex: 2, count: 4, siblingsAreZero: true };

describe('barXOf', () => {
  it('centres a lone bar in its group when the bars sit side by side', () => {
    // Posição 2 de 4, cada uma com 24 de passo: volta meia posição para o centro do grupo.
    expect(barXOf({ ...base, isStacked: false })).toBe(88);
  });

  it('leaves a stacked bar where it is, since every series shares the same x', () => {
    expect(barXOf({ ...base, isStacked: true })).toBe(100);
  });

  it('leaves a bar where it is when its siblings have values', () => {
    expect(barXOf({ ...base, siblingsAreZero: false, isStacked: false })).toBe(100);
  });

  it('leaves the only series of a chart where it is', () => {
    expect(barXOf({ ...base, barIndex: 0, count: 1, isStacked: false })).toBe(100);
  });
});

describe('barHeightOf', () => {
  it('keeps the 3px gap under a bar tall enough to afford it', () => {
    expect(barHeightOf(40)).toBe(37);
  });

  it('keeps a thin bar visible instead of trimming it away', () => {
    expect(barHeightOf(2)).toBe(1);
    expect(barHeightOf(0.4)).toBe(1);
  });

  it('draws nothing for a zero or negative height', () => {
    expect(barHeightOf(0)).toBe(0);
    expect(barHeightOf(-12)).toBe(0);
  });
});
