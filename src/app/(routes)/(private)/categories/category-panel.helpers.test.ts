import { describe, expect, it } from 'vitest';
import { placeRows } from './category-panel.helpers';
import { categoryTile } from './category.fixtures';

// Dados inventados.
const tile = categoryTile({ amount: 61000 });
const place = (name: string, amount: number) => ({ name, amount, count: 1 });
const read = (rows: ReturnType<typeof placeRows>) => rows.map(({ name, amount }) => [name, amount]);

describe('placeRows', () => {
  it('adds the installments and the rest, from the biggest to the smallest', () => {
    const places = [place('Mercado', 20000), place('Feira', 9000)];

    expect(read(placeRows({ tile, places, unposted: 25000 }))).toEqual([
      ['Parcelas previstas', 25000],
      ['Mercado', 20000],
      ['Feira', 9000],
      ['Outros lugares', 7000],
    ]);
  });

  it('has no extra row when the places close the total', () => {
    const places = [place('Mercado', 61000)];

    expect(read(placeRows({ tile, places, unposted: 0 }))).toEqual([['Mercado', 61000]]);
  });

  it('never shows a negative rest or an empty place', () => {
    const places = [place('Mercado', 70000), place('Estorno', -9000), place('Feira', 0)];

    expect(read(placeRows({ tile, places, unposted: 0 }))).toEqual([['Mercado', 70000]]);
  });

  it('keeps a place named like an extra row apart', () => {
    const places = [place('Outros lugares', 1000)];
    const keys = placeRows({ tile, places, unposted: 0 }).map(({ key }) => key);

    expect(new Set(keys).size).toBe(2);
  });

  it.each([
    ['the list is empty', { tile, places: [], unposted: 5000 }],
    ['nothing moved', { tile: categoryTile({ amount: 0 }), places: [place('A', 1)], unposted: 0 }],
    ['the value is missing', { tile: categoryTile({ amount: null }), places: [], unposted: 0 }],
    [
      'the category is of income',
      { tile: categoryTile({ kind: 'income' }), places: [place('A', 1)], unposted: 0 },
    ],
  ])('has nothing to show when %s', (_, input) => {
    expect(placeRows(input)).toEqual([]);
  });
});
