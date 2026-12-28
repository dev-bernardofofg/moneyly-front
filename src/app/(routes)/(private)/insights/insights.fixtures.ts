import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { IHistoryCategory, IHistoryItem } from '@/types/routes-insights.type';

// Dados inventados, só para os testes da tela Gastos.
export const historyCategory = (
  categoryId: string,
  amount: number,
  extra: Partial<IHistoryCategory> = {}
): IHistoryCategory => ({
  categoryId,
  name: `Categoria ${categoryId}`,
  amount,
  unposted: 0,
  count: 1,
  ...extra,
});

// month de 1 a 11: o período começa no dia 5 desse mês de 2026.
export const historyItem = (month: number, extra: Partial<IHistoryItem> = {}): IHistoryItem => {
  const start = String(month).padStart(2, '0');
  const end = String(month + 1).padStart(2, '0');
  return {
    periodId: `p${month}`,
    label: `Período ${month}`,
    startDate: `2026-${start}-05T03:00:00.000Z`,
    endDate: `2026-${end}-05T03:00:00.000Z`,
    income: 500000,
    expense: 100000,
    projectedExpense: 100000,
    isSelected: false,
    comparable: true,
    dataThrough: null,
    isOpen: false,
    categories: [],
    ...extra,
  };
};

export const insightsWith = (history: IHistoryItem[]): FinancialInsights => ({
  period: {
    id: 'p11',
    startDate: '2026-11-05T03:00:00.000Z',
    endDate: '2026-12-05T03:00:00.000Z',
    label: 'Período 11',
    isOpen: false,
  },
  spending: {
    income: 500000,
    expense: 100000,
    upcomingExpense: 0,
    projectedExpense: 100000,
    averageExpense: null,
    deltaPct: null,
    signal: 'stable',
    periodsCompared: 0,
    samePoint: null,
  },
  history,
  categories: [],
});
