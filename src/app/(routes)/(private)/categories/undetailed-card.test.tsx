import type { IUndetailed } from '@/types/routes-categories.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UndetailedCard } from './undetailed-card';

afterEach(cleanup);

const show = (undetailed: IUndetailed) => {
  const onSelect = vi.fn();
  render(
    <ul>
      <UndetailedCard undetailed={undetailed} isSelected={false} onSelect={onSelect} />
    </ul>
  );
  return { onSelect };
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

  it('shows only the missing strip without installments', () => {
    show({ amount: 90000, missingPct: 100, postedPct: 0 });

    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.queryByText('já nos cards')).not.toBeInTheDocument();
  });
});
