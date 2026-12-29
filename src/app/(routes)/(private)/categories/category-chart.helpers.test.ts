import type { ICategoryTile } from '@/types/routes-categories.type';
import { describe, expect, it } from 'vitest';
import { categoryBars, labelsFit } from './category-chart.helpers';

// Dados inventados.
const tile = (extra: Partial<ICategoryTile> = {}): ICategoryTile => ({
  id: 't1',
  name: 'Alimentação',
  isOwn: false,
  kind: 'expense',
  amount: 184000,
  otherAmount: 0,
  average: 165766,
  deltaPct: 11,
  columns: [],
  ...extra,
});

const columns = (...amounts: (number | null)[]) =>
  amounts.map((amount, index) => ({
    periodId: `p${index}`,
    month: 'outubro',
    amount,
    isSelected: false,
  }));

describe('categoryBars', () => {
  it('scales the bars including the average', () => {
    const bars = categoryBars(tile({ columns: columns(5000, 100, 0, null), average: 10000 }));

    expect(bars).toEqual({ heights: [50, 8, 4, 4], averageLine: 100 });
  });

  it('has no average line without an average', () => {
    expect(categoryBars(tile({ columns: columns(200, 100), average: null }))).toEqual({
      heights: [100, 50],
      averageLine: null,
    });
    expect(categoryBars(tile({ columns: columns(0, 0), average: null }))).toEqual({
      heights: [4, 4],
      averageLine: null,
    });
  });
});

describe('labelsFit', () => {
  const short = ['1,9 mil', '850', '2 mil'];

  it('shows the values when the longest one fits its column', () => {
    expect(labelsFit(short, 240)).toBe(true);
  });

  it('hides them all when a single one does not fit', () => {
    expect(labelsFit([...short.slice(1), '123,4 mil'], 170)).toBe(false);
    expect(labelsFit(short.slice(1), 170)).toBe(true);
  });

  it('hides six five-digit values on a narrow card', () => {
    expect(labelsFit(Array(6).fill('12,3 mil'), 238)).toBe(false);
  });

  it('estimates separators and spaces as narrower than digits', () => {
    expect(labelsFit(Array(6).fill('1,9 mil'), 285)).toBe(true);
    expect(labelsFit(Array(6).fill('888'), 201)).toBe(true);
    expect(labelsFit(Array(6).fill('10,6 mil'), 285)).toBe(false);
  });

  it('has no room before the box is measured', () => {
    expect(labelsFit(short, 0)).toBe(false);
  });
});
