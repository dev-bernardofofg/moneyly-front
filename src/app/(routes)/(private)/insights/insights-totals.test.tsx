import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { historyItem, insightsWith } from './insights.fixtures';
import { InsightsTotals } from './insights-totals';
import type { IPanelInsightsInput } from '@/types/routes-insights.type';

afterEach(cleanup);

const insights = (spending: IPanelInsightsInput['spending'], isOpen = false) => {
  const base = insightsWith([historyItem(11, { isSelected: true, isOpen })]);
  return {
    ...base,
    period: { ...base.period, isOpen },
    spending: { ...base.spending, ...spending },
  };
};

// O valor é o irmão do rótulo.
const value = (label: string) =>
  screen.getByText(label).nextElementSibling!.textContent!.replaceAll('\u00a0', ' ');

describe('InsightsTotals', () => {
  it('shows what was spent, what came in and what was left', () => {
    render(<InsightsTotals insights={insights({ expense: 30000, income: 50000 })} />);

    expect(value('Gastou')).toBe('R$ 300,00');
    expect(value('Entrou')).toBe('R$ 500,00');
    expect(value('Sobrou')).toBe('R$ 200,00');
    expect(screen.getByText('Sobrou').nextElementSibling).toHaveClass('text-income-strong');
    expect(screen.queryByText('Previsto')).not.toBeInTheDocument();
  });

  it('says what was missing, without a minus sign', () => {
    render(<InsightsTotals insights={insights({ expense: 70000, income: 50000 })} />);

    expect(value('Faltou')).toBe('R$ 200,00');
    expect(screen.getByText('Faltou').nextElementSibling).toHaveClass('text-expense-strong');
  });

  it('shows the forecast instead of the difference while open', () => {
    const open = { upcomingExpense: 5000, projectedExpense: 35000, expense: 30000 };
    render(<InsightsTotals insights={insights(open, true)} />);

    expect(value('Previsto')).toBe('R$ 350,00');
    expect(screen.queryByText(/Sobrou|Faltou/)).not.toBeInTheDocument();
  });

  it('hides the forecast without anything left to fall', () => {
    render(<InsightsTotals insights={insights({ upcomingExpense: 0 }, true)} />);

    expect(screen.queryByText('Previsto')).not.toBeInTheDocument();
    expect(screen.queryByText(/Sobrou|Faltou/)).not.toBeInTheDocument();
  });
});
