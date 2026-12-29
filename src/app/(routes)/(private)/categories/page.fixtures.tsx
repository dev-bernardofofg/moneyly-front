import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import { SidebarProvider } from '@/components/ui/sidebar';
import { PeriodProvider } from '@/contexts/period-provider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import type { IServerOptions } from '@/types/routes-categories.type';
import { NuqsAdapter } from 'nuqs/adapters/react';
import { historyCategory, historyItem, insightsWith } from '../insights/insights.fixtures';
import CategoriesPage from './page';

// Dados inventados, só para os testes da página. A API falsa guarda o que foi ocultado.
const category = (name: string): Category => ({
  id: name,
  name,
  userId: null,
  isGlobal: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
});

export const NAMES = [
  'Alimentação',
  'Compras',
  'Educação',
  'Lazer',
  'Moradia',
  'Outros',
  'Presentes',
  'Salário',
  'Saúde',
  'Serviços',
  'Transporte',
  'Vestuário',
];

// Em outubro o Transporte passa a Alimentação: a ordem dos blocos muda com o período.
const SPENT: Record<number, Record<string, number>> = {
  9: { Alimentação: 50000, Transporte: 20000 },
  10: { Alimentação: 40000, Transporte: 70000 },
  11: { Alimentação: 90000, Transporte: 30000 },
};

// Fatura sem as compras: a linha do card e a parcela que já caiu no Transporte.
const UNPOSTED_BILL = 90000;
const UNPOSTED_INSTALLMENT = 10000;

const spentIn = (month: number, billed: number[] = []) => {
  const rows = Object.entries(SPENT[month]).map(([name, amount]) => {
    let unposted = 0;
    if (billed.includes(month) && name === 'Transporte') unposted = UNPOSTED_INSTALLMENT;
    return historyCategory(name, amount, { name, unposted });
  });
  if (billed.includes(month)) rows.push(historyCategory('card-unposted', UNPOSTED_BILL));
  return rows;
};

const insightsFor = (periodId: string, billed: number[]): FinancialInsights => {
  const history = [9, 10, 11].map((month) =>
    historyItem(month, {
      isSelected: `p${month}` === periodId,
      categories: spentIn(month, billed),
    })
  );
  const base = insightsWith(history);
  const chosen = Number(periodId.slice(1));
  return {
    ...base,
    period: { ...base.period, id: periodId },
    spending: { ...base.spending, income: 500000, expense: 120000, periodsCompared: 2 },
    categories: spentIn(chosen).map(({ categoryId, name, amount }) => ({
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

const flowFor = (periodId: string): MoneyFlow => ({
  periodId,
  accounts: [{ accountId: 'acc', name: 'Conta Exemplo', type: 'checking', isActive: true }],
  income: [{ accountId: 'acc', categoryId: 'Salário', name: 'Salário', amount: 500000, count: 1 }],
  expenses: [],
  transfers: [],
  billPayments: [],
});

const periods = [9, 10, 11].map((month) => ({
  id: `p${month}`,
  label: `Período ${month}`,
  startDate: `2026-${String(month).padStart(2, '0')}-05T03:00:00.000Z`,
  endDate: `2026-${month + 1}-05T03:00:00.000Z`,
  transactionCount: 1,
  isCurrent: month === 11,
}));

const ownCategory = (name: string): Category => ({
  ...category(name),
  userId: 'user',
  isGlobal: false,
});

export const createServer = ({
  names = NAMES,
  own = [],
  unpostedMonths = [],
  places = [],
}: IServerOptions = {}) => {
  const hidden: string[] = [];
  const visible = (name: string) => !hidden.includes(name);

  return async ({ url = '', method, params }: AxiosRequestConfig) => {
    let periodId = 'p11';
    if (params?.periodId) periodId = params.periodId;
    if (method === 'DELETE') {
      hidden.push(decodeURIComponent(url.split('/').pop()!));
      return { success: true, data: null };
    }
    if (url === '/categories/') {
      const global = names.filter(visible).map(category);
      return { data: global.concat(own.filter(visible).map(ownCategory)) };
    }
    if (url === '/categories/hidden') {
      return { data: hidden.filter((name) => !own.includes(name)).map(category) };
    }
    if (url === '/overview/insights') return { data: insightsFor(periodId, unpostedMonths) };
    if (url === '/overview/insights/places') return { data: places };
    if (url === '/overview/card-bills') return { data: { bills: [] } };
    if (url === '/overview/money-flow') return { data: flowFor(periodId) };
    if (url === '/user/financial-periods') return { data: periods };
    return { data: [] };
  };
};

export const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

export const renderPage = (client: QueryClient) =>
  render(
    <NuqsAdapter>
      <QueryClientProvider client={client}>
        <PeriodProvider>
          <SidebarProvider>
            <CategoriesPage />
          </SidebarProvider>
        </PeriodProvider>
      </QueryClientProvider>
    </NuqsAdapter>
  );
