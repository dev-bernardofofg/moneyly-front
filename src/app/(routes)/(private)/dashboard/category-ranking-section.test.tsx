import type { DashboardStats } from '@/api/generated/types/DashboardStats';
import { rankExpenses } from '@/components/cards/category-ranking.helpers';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CategoryBlocksSection } from './category-blocks-section';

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

const SPENDING = [
  item('Moradia', 51800),
  item('Alimentação', 22862),
  item('Transporte', 16600),
  item('Saúde', 7738),
  item('Lazer', 1000),
];

const stats = (totalExpense: number): DashboardStats => ({
  totalIncome: 0,
  totalExpense,
  balance: 0,
  percentUsed: null,
  remainingBudget: 0,
});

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
  });

  it('keeps a category named Outras apart from the folded ones', () => {
    const ranking = rankExpenses([...SERIES, item('Outras', 50000)]);

    expect(new Set(ranking.map(({ key }) => key)).size).toBe(ranking.length);
  });
});

describe('CategoryBlocksSection', () => {
  it('shows the title, the period total and one labelled block per category', () => {
    render(<CategoryBlocksSection series={SPENDING} loading={false} />);

    expect(screen.getByRole('heading', { name: 'Para onde foi' })).toBeInTheDocument();
    expect(screen.getByText(/R\$\s1\.000,00/)).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Para onde foi' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(
      within(list).getByRole('img', { name: /^Alimentação, R\$\s228,62, 23%$/ })
    ).toHaveTextContent('Alimentação');
    expect(screen.getByRole('link', { name: 'Ver gastos' })).toHaveAttribute('href', '/insights');
  });

  it('totals what the period spent and explains the refunds left out of the blocks', () => {
    const series = [item('Alimentação', 50000)];
    render(<CategoryBlocksSection series={series} stats={stats(30000)} loading={false} />);

    expect(screen.getByText(/^R\$\s300,00$/)).toBeInTheDocument();
    expect(screen.getByText(/^− R\$\s200,00 em estornos$/)).toBeInTheDocument();
  });

  it('adds no refund line when the blocks match what the period spent', () => {
    render(<CategoryBlocksSection series={SPENDING} stats={stats(100000)} loading={false} />);

    expect(screen.getByText(/^R\$\s1\.000,00$/)).toBeInTheDocument();
    expect(screen.queryByText(/estornos/)).not.toBeInTheDocument();
  });

  it('lists below the categories that do not fit inside their block', () => {
    render(<CategoryBlocksSection series={SPENDING} loading={false} />);

    const small = screen.getByRole('img', { name: /^Lazer, R\$\s10,00, 1%$/ });
    expect(small).toBeEmptyDOMElement();
    expect(screen.getByText('Lazer').closest('li')).toHaveTextContent(/R\$\s10,00/);
    expect(screen.getAllByText('Alimentação')).toHaveLength(1);
  });

  it('keeps the full name and the amount of a block in its title', () => {
    const name = 'Assinaturas e serviços de streaming';
    render(<CategoryBlocksSection series={[item(name, 22862)]} loading={false} />);

    expect(screen.getByRole('img')).toHaveAttribute(
      'title',
      expect.stringMatching(/^Assinaturas e serviços de streaming, R\$\s228,62/)
    );
  });

  it('shows the loading state without total or empty message', () => {
    render(<CategoryBlocksSection series={SPENDING} loading />);

    expect(screen.getByLabelText('Carregando gastos por categoria')).toBeInTheDocument();
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument();
    expect(screen.queryByText('Nenhum gasto neste período.')).not.toBeInTheDocument();
  });

  it('offers to try again when the spending fails to load', () => {
    const onRetry = vi.fn();
    render(<CategoryBlocksSection series={SPENDING} loading={false} error onRetry={onRetry} />);

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os gastos.');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument();
  });

  it('says there is no spending when the period only has income', () => {
    render(<CategoryBlocksSection series={[item('Salário', 0, 486000)]} loading={false} />);

    expect(screen.getByText('Nenhum gasto neste período.')).toBeInTheDocument();
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument();
  });
});

describe('CategoryBlocksSection with a measured box', () => {
  const REVIEW = [
    item('Moradia', 599000),
    item('Alimentação', 437000),
    item('Transporte', 245000),
    item('Saúde', 102000),
    item('Lazer', 99000),
    item('Pets', 44000),
  ];
  let resize: (width: number, height: number) => void = () => {};

  afterEach(() => vi.unstubAllGlobals());

  it('labels the largest block once the box turns out to have room for it', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          resize = (width, height) =>
            callback(
              [{ contentRect: { width, height } } as ResizeObserverEntry],
              {} as ResizeObserver
            );
        }
        observe() {}
        disconnect() {}
      }
    );
    const { rerender } = render(<CategoryBlocksSection series={REVIEW} loading />);
    rerender(<CategoryBlocksSection series={REVIEW} loading={false} />);
    expect(screen.getByRole('img', { name: /^Moradia/ })).toBeEmptyDOMElement();

    act(() => resize(520, 371));

    expect(screen.getByRole('img', { name: /^Moradia/ })).toHaveTextContent('Moradia');
    expect(screen.getAllByText('Moradia')).toHaveLength(1);
  });
});
