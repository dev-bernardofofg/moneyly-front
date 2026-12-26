import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FlowCards } from './flow-cards';

const stats = (totalIncome: number, totalExpense: number) => ({
  totalIncome,
  totalExpense,
  balance: totalIncome - totalExpense,
  percentUsed: null,
  remainingBudget: 0,
});

afterEach(cleanup);

describe('FlowCards', () => {
  it('shows both flows with their change and the cut date', () => {
    render(
      <FlowCards
        loading={false}
        stats={stats(520000, 98000)}
        samePoint={{
          through: '2026-12-09T03:00:00.000Z',
          incomeDeltaPct: 4,
          expenseDeltaPct: -32,
        }}
      />
    );

    expect(screen.getByText('Entrou')).toBeInTheDocument();
    expect(screen.getByText('Saiu')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s5\.200,00/)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s980,00/)).toBeInTheDocument();
    expect(screen.getByText('32%')).toBeInTheDocument();
    expect(screen.getByText('subiu')).toBeInTheDocument();
    expect(screen.getByText('caiu')).toBeInTheDocument();
    expect(screen.getAllByText(/até 09\/12/)).toHaveLength(2);
  });

  it('stacks on a very narrow box so a five digit value is never cut', () => {
    render(<FlowCards loading={false} stats={stats(1234567, 9876543)} samePoint={null} />);

    const amount = screen.getByText(/R\$\s12\.345,67/);
    expect(amount).not.toHaveClass('truncate');
    const section = screen.getByRole('region', { name: 'Entradas e saídas' });
    expect(section).toHaveClass('@container');
    expect(section.firstElementChild).toHaveClass('grid-cols-1', '@xs:grid-cols-2');
  });

  it('shows a dash and no pill without data', () => {
    render(<FlowCards loading={false} samePoint={null} />);

    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });

  it('shows no pill next to a dash when only the comparison arrived', () => {
    render(
      <FlowCards
        loading={false}
        samePoint={{
          through: '2026-12-09T03:00:00.000Z',
          incomeDeltaPct: 4,
          expenseDeltaPct: -32,
        }}
      />
    );

    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.queryByText(/%|até/)).not.toBeInTheDocument();
  });
});
