import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICategoryTile, ICategoryTileProps } from '@/types/routes-categories.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../accounts/money-flow-section.test-utils';
import { categoryColumns, categoryTile } from './category.fixtures';
import { describeTile } from './category.helpers';
import { CategoryCard } from './category-card';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const stubWidth = (width: number) =>
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe() {
        const entry = { contentRect: { width, height: 120 } } as ResizeObserverEntry;
        this.callback([entry], {} as ResizeObserver);
      }
      disconnect() {}
    }
  );

const show = (tile: ICategoryTile, extra: Partial<ICategoryTileProps> = {}) => {
  const onSelect = vi.fn();
  const view = render(
    <ul>
      <CategoryCard
        tile={tile}
        isSelected={false}
        isLoading={false}
        periodId="p12"
        onSelect={onSelect}
        {...extra}
      />
    </ul>
  );
  return { ...view, onSelect };
};

describe('CategoryCard', () => {
  it('lets the own tag drop below the name instead of cutting it', () => {
    stubChartSize();
    show(categoryTile({ name: 'Academia', isOwn: true }));

    expect(screen.getByText('Academia').parentElement).toHaveClass('flex-wrap');
  });

  it('has a choose button and a link to the transactions of the category', () => {
    stubChartSize();
    const tile = categoryTile();
    const { onSelect } = show(tile);

    const button = screen.getByRole('button');
    expect(button).toHaveAccessibleName(describeTile(tile));
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('title', 'Lazer');
    expect(button).toHaveAttribute('data-category-tile', 'fun');
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith('fun');
    expect(screen.getByRole('link', { name: 'Ver lançamentos de Lazer' })).toHaveAttribute(
      'href',
      '/transactions?category=fun'
    );
  });

  it('shows the whole value, the pill, the months and the value of each column', () => {
    stubWidth(400);
    show(categoryTile());

    expect(screen.getByText('R$ 610')).toBeInTheDocument();
    expect(screen.getByText('subiu')).toBeInTheDocument();
    expect(screen.getByText('Out')).toBeInTheDocument();
    expect(screen.getByText('Dez')).toBeInTheDocument();
    expect(screen.getByText(FN_UTILS_NUMBERS.shortAmount(35000))).toBeInTheDocument();
    expect(screen.getByText(FN_UTILS_NUMBERS.shortAmount(52000))).toBeInTheDocument();
  });

  it('hides every column value when one of them does not fit', () => {
    stubWidth(90);
    const columns = categoryColumns.map((column, position) => {
      if (position === 0) return { ...column, amount: 1234500 };
      return column;
    });
    show(categoryTile({ columns }));

    expect(screen.queryByText(FN_UTILS_NUMBERS.shortAmount(52000))).not.toBeInTheDocument();
    expect(screen.queryByText(FN_UTILS_NUMBERS.shortAmount(1234500))).not.toBeInTheDocument();
    expect(screen.getByText('Out')).toBeInTheDocument();
  });

  it('puts a plus on income and tags the own ones', () => {
    stubChartSize();
    show(categoryTile({ kind: 'income', amount: 756000, isOwn: true }), { isSelected: true });

    expect(screen.getByText('+ R$ 7.560')).toHaveClass('text-income-strong');
    expect(screen.getByText('Sua')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a dash, never zero, when the incomes did not load', () => {
    stubChartSize();
    show(categoryTile({ kind: 'income', amount: null, deltaPct: null }));

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('R$ 0')).not.toBeInTheDocument();
  });

  it.each([
    ['income', 'Também saiu'],
    ['expense', 'Também entrou'],
  ] as const)('shows the other side of a still %s category instead of a zero', (kind, label) => {
    stubChartSize();
    show(categoryTile({ kind, amount: 0, otherAmount: 7000, deltaPct: null }));

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText('R$ 70')).toBeInTheDocument();
    expect(screen.queryByText('R$ 0')).not.toBeInTheDocument();
  });

  it('does not call the value unavailable while it loads', () => {
    stubChartSize();
    show(categoryTile({ kind: 'income', amount: null }), { isLoading: true });

    expect(screen.queryByText('—')).not.toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAccessibleName('Lazer: carregando valor. Ver detalhe');
  });
});
