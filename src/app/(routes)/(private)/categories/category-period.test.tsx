import type { ICategoryPeriodSummary } from '@/types/routes-categories.type';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CategoryPeriod } from './category-period';

vi.mock('@/hooks/use-periods', () => ({
  usePeriods: () => ({
    periods: [{ id: 'p12', label: 'Dezembro 2026', startDate: '2026-12-05T03:00:00.000Z' }],
    selectedPeriodId: 'p12',
    onPeriodSelect: vi.fn(),
    loading: false,
  }),
}));

afterEach(cleanup);

const summary = (extra: Partial<ICategoryPeriodSummary> = {}): ICategoryPeriodSummary => ({
  spent: 797300,
  earned: 876000,
  compared: 5,
  isOpen: true,
  ...extra,
});

const show = (value: ICategoryPeriodSummary | null, isLoading = false) =>
  render(
    <ul>
      <CategoryPeriod summary={value} isLoading={isLoading} />
    </ul>
  );

describe('CategoryPeriod', () => {
  it('shows the period navigator and both totals with their signs', () => {
    show(summary());

    expect(screen.getByRole('button', { name: 'Período anterior' })).toBeInTheDocument();
    expect(screen.getByText('− R$ 7.973')).toHaveClass('text-expense-strong');
    expect(screen.getByText('+ R$ 8.760')).toHaveClass('text-income-strong');
    expect(screen.getByText('vs. média de 5 períodos · parcial até hoje')).toBeInTheDocument();
  });

  it('shows zero without sign or colour', () => {
    show(summary({ spent: 0, earned: 0 }));

    const zeros = screen.getAllByText('R$ 0');
    expect(zeros).toHaveLength(2);
    zeros.forEach((zero) => {
      expect(zero).not.toHaveClass('text-expense-strong');
      expect(zero).not.toHaveClass('text-income-strong');
    });
  });

  it('flips the sign, without colour, when refunds pass the spending', () => {
    show(summary({ spent: -4500 }));

    expect(screen.getByText('+ R$ 45')).not.toHaveClass('text-income-strong');
  });

  it('shows dashes when the values are unavailable', () => {
    show(null);

    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.getByText('Valores indisponíveis')).toBeInTheDocument();
  });

  it('keeps the loading skeleton out of paragraphs', () => {
    const { container } = show(null, true);

    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    expect(container.querySelector('p div')).not.toBeInTheDocument();
  });

  it('shows neither dashes nor the unavailable words while loading', () => {
    show(null, true);

    expect(screen.queryByText('—')).not.toBeInTheDocument();
    expect(screen.queryByText('Valores indisponíveis')).not.toBeInTheDocument();
  });
});
