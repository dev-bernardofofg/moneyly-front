import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CategoryRankingSection } from './category-ranking-section';
import { rankExpenses } from './category-ranking.helpers';

const item = (name: string, expense: number, income = 0) => ({ name, expense, income });

const SERIES = [
  item('Lazer', 30000),
  item('Salário', 0, 486000),
  item('Moradia', 60000),
  item('C', 5000),
  item('D', 4000),
  item('E', 3000),
  item('F', 2000),
  item('G', 1000),
];

afterEach(cleanup);

describe('rankExpenses', () => {
  it('ranks only expenses, folds the rest and measures against the biggest', () => {
    const ranking = rankExpenses(SERIES);

    expect(ranking.map(({ name, amount }) => [name, amount])).toEqual([
      ['Moradia', 60000],
      ['Lazer', 30000],
      ['C', 5000],
      ['D', 4000],
      ['E', 3000],
      ['Outras', 3000],
    ]);
    expect(ranking[0]!.widthPct).toBe(100);
    expect(ranking[1]!.widthPct).toBe(50);
  });

  it('keeps a category named Outras apart from the folded ones', () => {
    const ranking = rankExpenses([...SERIES, item('Outras', 50000)]);

    expect(new Set(ranking.map(({ key }) => key)).size).toBe(ranking.length);
  });

  it('never draws a bar wider than the track when Outras is the biggest', () => {
    const even = Array.from({ length: 12 }, (_, index) => item(`Categoria ${index}`, 1000));

    expect(Math.max(...rankExpenses(even).map(({ widthPct }) => widthPct))).toBe(100);
  });
});

describe('CategoryRankingSection', () => {
  it('lists the categories with their amounts', () => {
    render(<CategoryRankingSection series={SERIES} loading={false} />);

    const list = screen.getByRole('list', { name: 'Gastos por categoria' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(6);
    expect(within(list).getByText(/R\$\s600,00/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver gastos' })).toHaveAttribute('href', '/insights');
  });

  it('says there is no spending when the period only has income', () => {
    render(<CategoryRankingSection series={[item('Salário', 0, 486000)]} loading={false} />);

    expect(screen.getByText('Nenhum gasto neste período.')).toBeInTheDocument();
  });
});
