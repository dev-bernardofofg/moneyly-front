import type { ICategoryTile, ICategoryTileProps } from '@/types/routes-categories.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { categoryTile } from './category.fixtures';
import { describeTile } from './category.helpers';
import { CategoryTile } from './category-tile';

afterEach(cleanup);

const show = (tile: ICategoryTile, extra: Partial<ICategoryTileProps> = {}) => {
  const onSelect = vi.fn();
  const view = render(
    <ul>
      <CategoryTile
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

describe('CategoryTile', () => {
  it('has a choose button and a link to the transactions of the category', () => {
    const tile = categoryTile();
    const { onSelect } = show(tile);

    const button = screen.getByRole('button');
    expect(button).toHaveAccessibleName(describeTile(tile));
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('title', 'Lazer');
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith('fun');
    expect(screen.getByRole('link', { name: 'Ver lançamentos de Lazer' })).toHaveAttribute(
      'href',
      '/transactions?category=fun'
    );
  });

  it('marks the chosen tile', () => {
    show(categoryTile(), { isSelected: true });

    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows the whole amount and reads a bad variation as a rise', () => {
    show(categoryTile({ amount: 61000, deltaPct: 53 }));

    expect(screen.getByText('R$ 610')).toBeInTheDocument();
    expect(screen.getByText('subiu')).toBeInTheDocument();
    expect(screen.getByText('53%')).toBeInTheDocument();
    expect(screen.getByText('53%').closest('[data-slot="badge"]')).toHaveClass(
      'text-expense-strong'
    );
  });

  it('says "na média" below one percent', () => {
    show(categoryTile({ deltaPct: 0.4 }));

    expect(screen.getByText('na média')).toBeInTheDocument();
  });

  it('has no pill without average', () => {
    show(categoryTile({ average: null, deltaPct: null }));

    expect(screen.queryByText('na média')).not.toBeInTheDocument();
    expect(screen.queryByText('%', { exact: false })).not.toBeInTheDocument();
  });

  it('puts a plus on income', () => {
    show(categoryTile({ kind: 'income', amount: 756000 }));

    expect(screen.getByText('+ R$ 7.560')).toHaveClass('text-income-strong');
  });

  it('says a still category had no movement, with its average', () => {
    show(categoryTile({ amount: 0, average: 19200, deltaPct: null }));

    expect(screen.getByText('Sem movimento')).toBeInTheDocument();
    expect(screen.getByText('média R$ 192')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveClass('border-dashed');
  });

  it('says a category was never used', () => {
    show(categoryTile({ kind: 'unused', amount: 0, average: null, deltaPct: null }));

    expect(screen.getByText('Nunca usada')).toBeInTheDocument();
    expect(screen.queryByText('R$ 0')).not.toBeInTheDocument();
  });

  it('shows a dash when the value did not load', () => {
    show(categoryTile({ kind: 'unknown', amount: null, deltaPct: null, columns: [] }));

    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('tags the own categories', () => {
    show(categoryTile({ isOwn: true }));

    expect(screen.getByText('Lazer').parentElement).toContainElement(screen.getByText('Sua'));
  });

  it('keeps the own tag while the values load', () => {
    show(categoryTile({ isOwn: true, amount: null }), { isLoading: true });

    expect(screen.getByText('Sua')).toBeInTheDocument();
  });

  it('shows a dash, never zero, when the incomes of an income tile did not load', () => {
    show(categoryTile({ kind: 'income', amount: null, deltaPct: null }));

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('Sem movimento')).not.toBeInTheDocument();
    expect(screen.queryByText('R$ 0')).not.toBeInTheDocument();
    expect(screen.queryByText('+', { exact: false })).not.toBeInTheDocument();
  });

  it('does not call the value unavailable while it loads', () => {
    show(categoryTile({ kind: 'unknown', amount: null, columns: [] }), { isLoading: true });

    expect(screen.queryByText('—')).not.toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAccessibleName('Lazer: carregando valor. Ver detalhe');
  });
});
