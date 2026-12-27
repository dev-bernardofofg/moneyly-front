import type { Account } from '@/api/generated/types/Account';
import type { CardBills } from '@/api/generated/types/CardBills';
import { SidebarProvider } from '@/components/ui/sidebar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { flow } from './money-flow-section.fixtures';
import AccountsPage from './page';

// Dados inventados, só para os testes da página.
export const MAIN = '11111111-1111-4111-8111-111111111111';
export const DAILY = '22222222-2222-4222-8222-222222222222';
export const SAVINGS = '33333333-3333-4333-8333-333333333333';
export const CARD = '44444444-4444-4444-8444-444444444444';
export const BARE_CARD = '77777777-7777-4777-8777-777777777777';

export const account = (id: string, name: string, extra: Partial<Account> = {}): Account => ({
  id,
  userId: 'user',
  name,
  type: 'checking',
  closingDay: null,
  dueDay: null,
  creditLimit: null,
  openingBalance: 0,
  currentBalance: 1000,
  openingBalanceDate: '2026-11-02T15:00:00.000Z',
  dataThrough: '2026-12-20T15:00:00.000Z',
  lastImportFrom: null,
  lastImportThrough: null,
  lastImportDueDate: null,
  statementKey: null,
  cdiPercent: null,
  freshness: 'fresh',
  isDefault: false,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

export const main = account(MAIN, 'Principal', { isDefault: true, currentBalance: 250000 });
export const daily = account(DAILY, 'Diária', {
  currentBalance: -5000,
  freshness: 'stale',
  dataThrough: '2026-12-13T15:00:00.000Z',
});
export const savings = account(SAVINGS, 'Reserva', {
  type: 'savings',
  currentBalance: 900000,
  cdiPercent: 115,
  estimatedYield: 1234,
  yieldThrough: '2026-12-24T15:00:00.000Z',
});
export const card = account(CARD, 'Cartão Azul', {
  type: 'credit_card',
  closingDay: 28,
  dueDay: 7,
  creditLimit: 500000,
});
export const bareCard = account(BARE_CARD, 'Cartão Verde', {
  type: 'credit_card',
  closingDay: 1,
  dueDay: 10,
});

export const accounts: Account[] = [main, daily, savings, card, bareCard];

const bill = (accountId: string, total: number, limit: number | null) => ({
  accountId,
  total,
  limit: limit === null ? null : { total: limit, used: limit / 4, available: (limit / 4) * 3 },
  dueDate: '2027-01-07T03:00:00.000Z',
  closingDate: null,
});

export const cardBills = {
  total: 153000,
  bills: [bill(CARD, 123000, 500000), bill(BARE_CARD, 30000, null)],
} as unknown as CardBills;

// Como o back: só há fatura de cartão cadastrado.
const billsOf = (list: Account[]): CardBills => {
  const bills = cardBills.bills.filter(({ accountId }) => list.some(({ id }) => id === accountId));
  let total = 0;
  for (const item of bills) total += item.total;
  return { ...cardBills, bills, total };
};

export const answerWith =
  (list: Account[] = accounts) =>
  async ({ url, params }: AxiosRequestConfig) => {
    if (url === '/accounts/') return { data: list };
    if (url === '/overview/card-bills') return { data: billsOf(list) };
    if (url === '/overview/money-flow') return { data: { ...flow, periodId: params.periodId } };
    return { data: [] };
  };

export const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

export const pageTree = (
  client: QueryClient,
  searchParams?: string,
  onUrlUpdate?: OnUrlUpdateFunction
) => (
  <NuqsTestingAdapter hasMemory searchParams={searchParams} onUrlUpdate={onUrlUpdate}>
    <QueryClientProvider client={client}>
      <SidebarProvider>
        <AccountsPage />
      </SidebarProvider>
    </QueryClientProvider>
  </NuqsTestingAdapter>
);

export const renderPage = (
  client: QueryClient,
  searchParams?: string,
  onUrlUpdate?: OnUrlUpdateFunction
) => render(pageTree(client, searchParams, onUrlUpdate));
