import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type {
  IHistoryCategory,
  IHistoryItem,
  IPanelInsightsInput,
} from '@/types/routes-insights.type';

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
  zeroedCategories: [],
});

// Outubro comparável e novembro escolhido. "Lazer" zerou em novembro.
const PANEL_OCTOBER = [
  historyCategory('food', 40000, { name: 'Alimentação' }),
  historyCategory('transport', 30000, { name: 'Transporte' }),
  historyCategory('fun', 20000, { name: 'Lazer' }),
];
const PANEL_NOVEMBER = [
  historyCategory('food', 90000, { name: 'Alimentação', count: 0 }),
  historyCategory('transport', 10000, { name: 'Transporte', count: 12, unposted: 2000 }),
];

const listed = ({ categoryId, name, amount }: IHistoryCategory, averageAmount: number | null) => ({
  categoryId,
  name,
  amount,
  share: 0,
  averageAmount,
  deltaPct: null,
  signal: 'stable' as const,
});

export const panelInsights = ({
  selected,
  spending,
  november = PANEL_NOVEMBER,
  october = PANEL_OCTOBER,
}: IPanelInsightsInput = {}): FinancialInsights => {
  const base = insightsWith([
    historyItem(10, { expense: 90000, projectedExpense: 90000, categories: october }),
    historyItem(11, { isSelected: true, categories: november, ...selected }),
  ]);
  return {
    ...base,
    spending: {
      ...base.spending,
      averageExpense: 90000,
      deltaPct: 11.1,
      signal: 'up',
      periodsCompared: 1,
      ...spending,
    },
    categories: november.map((category) => {
      const before = october.find((item) => item.categoryId === category.categoryId);
      let average = 0;
      if (before) average = before.amount;
      return listed(category, average);
    }),
    zeroedCategories: october
      .filter(({ amount }) => amount > 0)
      .filter(({ categoryId }) => !november.some((item) => item.categoryId === categoryId))
      .map(({ categoryId, name, amount }) => ({ categoryId, name, averageAmount: amount })),
  };
};
