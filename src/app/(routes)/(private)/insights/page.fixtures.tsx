import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { SidebarProvider } from '@/components/ui/sidebar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { enableHistorySync, NuqsAdapter } from 'nuqs/adapters/react';
import { historyCategory, historyItem, insightsWith } from './insights.fixtures';
import InsightsPage from './page';

// Como no adaptador do Next, o pushState feito fora do nuqs chega ao useQueryState.
enableHistorySync();

// Dados inventados, só para os testes da página.
export const FOOD = '11111111-1111-4111-8111-111111111111';
export const TRANSPORT = '22222222-2222-4222-8222-222222222222';
export const UNKNOWN = '99999999-9999-4999-8999-999999999999';
// Sete categorias: a última dobra em "Demais".
export const EXTRAS = [3, 4, 5, 6, 7].map((digit) => `${digit}0000000-0000-4000-8000-000000000000`);

export const MONTH_NAMES: Record<number, string> = {
  7: 'julho',
  8: 'agosto',
  9: 'setembro',
  10: 'outubro',
  11: 'novembro',
};

const categories = [
  historyCategory(FOOD, 90000, { name: 'Alimentação', count: 3 }),
  historyCategory(TRANSPORT, 60000, { name: 'Transporte', count: 2 }),
  ...EXTRAS.map((id, index) =>
    historyCategory(id, 5000 - index * 500, { name: `Extra ${index + 1}` })
  ),
];

export const insightsFor = (months: number[], periodId?: string): FinancialInsights => {
  let chosen = `p${months[months.length - 1]}`;
  if (periodId) chosen = periodId;
  const history = months.map((month) =>
    historyItem(month, { isSelected: `p${month}` === chosen, categories })
  );
  const base = insightsWith(history);
  return {
    ...base,
    period: { ...base.period, id: chosen },
    spending: {
      ...base.spending,
      expense: 100000,
      averageExpense: 90000,
      deltaPct: 11.1,
      signal: 'up',
      periodsCompared: 1,
    },
    categories: categories.map(({ categoryId, name, amount }) => ({
      categoryId,
      name,
      amount,
      share: 0,
      averageAmount: amount,
      deltaPct: 0,
      signal: 'stable' as const,
    })),
  };
};

export const candidate = {
  title: 'Streaming Exemplo',
  categoryId: FOOD,
  categoryName: 'Lazer',
  averageAmount: 3000,
  occurrences: 3,
  cadence: 'monthly',
  firstDate: '2026-08-05T03:00:00.000Z',
  lastDate: '2026-10-05T03:00:00.000Z',
  nextEstimatedDate: '2026-11-05T03:00:00.000Z',
  monthlyCost: 3000,
};

export const answerWith =
  (months: number[] = [9, 10, 11]) =>
  async (config: AxiosRequestConfig) => {
    if (config.url === '/overview/insights') {
      return { data: insightsFor(months, config.params?.periodId) };
    }
    if (config.url === '/overview/insights/places') {
      return { data: [{ name: 'Mercado Exemplo', amount: 1000, count: 2 }] };
    }
    if (config.url === '/overview/card-bills') return { data: { bills: [] } };
    return { data: [] };
  };

export const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

export const pageTree = (client: QueryClient) => (
  <NuqsAdapter>
    <QueryClientProvider client={client}>
      <SidebarProvider>
        <InsightsPage />
      </SidebarProvider>
    </QueryClientProvider>
  </NuqsAdapter>
);

export const renderPage = (client: QueryClient) => render(pageTree(client));
