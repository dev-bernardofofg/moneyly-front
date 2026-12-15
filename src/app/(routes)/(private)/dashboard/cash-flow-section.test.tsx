import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CashFlowSection } from './cash-flow-section';

const STATS = {
  totalIncome: 486000,
  totalExpense: 271845,
  balance: 214155,
  percentUsed: null,
  remainingBudget: 0,
};

afterEach(cleanup);

describe('CashFlowSection', () => {
  it('shows income, expenses and how the spending compares to the average', () => {
    render(
      <CashFlowSection
        stats={STATS}
        comparison={{ signal: 'up', deltaPct: 18.4, topHighlight: null }}
        loading={false}
      />
    );

    expect(screen.getByText(/R\$\s4\.860,00/)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s2\.718,45/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '18% acima da média' })).toHaveAttribute(
      'href',
      '/insights'
    );
  });

  it('shows a dash instead of loading forever when the overview fails', () => {
    render(<CashFlowSection loading={false} />);

    expect(screen.getAllByText('—')).toHaveLength(2);
  });

  it('says when the spending is below the average', () => {
    render(
      <CashFlowSection
        stats={STATS}
        comparison={{ signal: 'down', deltaPct: -12, topHighlight: null }}
        loading={false}
      />
    );

    expect(screen.getByText('12% abaixo da média')).toBeInTheDocument();
  });

  it('says nothing when the spending is stable or has no average', () => {
    const { rerender } = render(
      <CashFlowSection
        stats={STATS}
        comparison={{ signal: 'stable', deltaPct: 1, topHighlight: null }}
        loading={false}
      />
    );
    expect(screen.queryByText(/da média/)).not.toBeInTheDocument();

    rerender(
      <CashFlowSection
        stats={STATS}
        comparison={{ signal: 'up', deltaPct: null, topHighlight: null }}
        loading={false}
      />
    );
    expect(screen.queryByText(/da média/)).not.toBeInTheDocument();
  });
});
