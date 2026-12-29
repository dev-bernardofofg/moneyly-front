import type { IUndetailed } from '@/types/routes-categories.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UndetailedCard } from './undetailed-card';

afterEach(cleanup);

const show = (undetailed: IUndetailed) => {
  const onSelect = vi.fn();
  const card = (periodId: string, values: IUndetailed) => (
    <ul>
      <UndetailedCard
        undetailed={values}
        periodId={periodId}
        isSelected={false}
        onSelect={onSelect}
      />
    </ul>
  );
  const view = render(card('p10', undetailed));
  const changePeriod = (values: IUndetailed) => view.rerender(card('p11', values));
  return { onSelect, changePeriod };
};

describe('UndetailedCard', () => {
  it('splits the bill, chooses in the panel and links to the check-in', () => {
    const { onSelect } = show({ amount: 90000, missingPct: 78, postedPct: 22 });

    expect(screen.getByText('Fatura informada sem as compras')).toBeInTheDocument();
    expect(screen.getByText('sem compras')).toBeInTheDocument();
    expect(screen.getByText('22%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Enviar a fatura' })).toHaveAttribute(
      'href',
      '/check-in'
    );
    const button = screen.getByRole('button', { name: /^Não detalhado: .*78% sem compras/ });
    expect(button).toHaveAttribute('data-category-tile', 'undetailed');
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith('undetailed');
  });

  it('fades the old values out before the new ones on a period change', async () => {
    const { changePeriod } = show({ amount: 90000, missingPct: 78, postedPct: 22 });

    changePeriod({ amount: 50000, missingPct: 60, postedPct: 40 });

    expect(screen.getByText(/900/)).toBeInTheDocument();
    expect(screen.getByText('78%')).toBeInTheDocument();
    expect(await screen.findByText(/500/)).toBeInTheDocument();
    expect(await screen.findByText('60%')).toBeInTheDocument();
    expect(screen.queryByText(/900/)).not.toBeInTheDocument();
    expect(screen.queryByText('78%')).not.toBeInTheDocument();
  });

  it('shows only the missing share without installments', () => {
    show({ amount: 90000, missingPct: 100, postedPct: 0 });

    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.queryByText('já nos cards')).not.toBeInTheDocument();
  });
});
