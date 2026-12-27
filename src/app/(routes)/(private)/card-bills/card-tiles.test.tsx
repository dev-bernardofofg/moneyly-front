import type { ICardTile } from '@/types/routes-card-bills.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CardTiles } from './card-tiles';

const inter: ICardTile = {
  id: 'inter',
  name: 'Crédito Inter',
  bill: {
    total: 233637,
    dueDate: '2027-01-07T03:00:00.000Z',
    closingDate: '2026-12-29T03:00:00.000Z',
    limit: { total: 1101000, used: 530929, available: 570071 },
  },
};
const nubank: ICardTile = {
  id: 'nubank',
  name: 'Crédito Nubank',
  bill: { total: 19946, dueDate: null, closingDate: null, limit: null },
};
const onChange = vi.fn();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-27T15:00:00.000Z');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  onChange.mockClear();
});

describe('CardTiles', () => {
  it('compares the cards and marks the chosen one', () => {
    render(<CardTiles cards={[inter, nubank]} value="inter" total={253583} onChange={onChange} />);

    expect(
      screen.getByRole('button', {
        name: /Crédito Inter, R\$\s?2\.336,37, vence 07\/01, fecha em 2 dias, 48% do limite/,
      })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('R$ 2.535,83')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Crédito Nubank/ }));
    expect(onChange).toHaveBeenCalledWith('nubank');
  });

  it('says nothing about a due date or limit the card does not have', () => {
    render(<CardTiles cards={[nubank]} value="nubank" total={19946} onChange={onChange} />);

    const tile = screen.getByRole('button', { name: /Crédito Nubank/ });
    expect(tile).toHaveAccessibleName(/^Crédito Nubank, R\$\s199,46$/);
    expect(tile).not.toHaveTextContent('%');
  });

  it('waits for the bills without calling them unavailable', () => {
    render(
      <CardTiles
        cards={[{ ...inter, bill: null }]}
        value="inter"
        total={null}
        isLoading
        onChange={onChange}
      />
    );

    const tile = screen.getByRole('button', { name: 'Crédito Inter, carregando fatura' });
    expect(tile.querySelector('.animate-pulse')).not.toBeNull();
    expect(screen.queryByText('—')).not.toBeInTheDocument();
  });

  it('keeps a card without its bill reachable', () => {
    render(
      <CardTiles
        cards={[{ ...inter, bill: null }]}
        value="inter"
        total={null}
        onChange={onChange}
      />
    );

    expect(screen.getByRole('button', { name: /Crédito Inter/ })).toHaveTextContent('—');
  });
});
