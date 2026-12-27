import type { Account } from '@/api/generated/types/Account';
import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { Transaction } from '@/api/generated/types/Transaction';
import type { Transfer } from '@/api/generated/types/Transfer';
import type { AxiosRequestConfig } from 'axios';
import { MoneyFlowSection } from './money-flow-section';
import { useMoneyFlowAction } from './money-flow.action';

// Dados inventados, só para os testes do bloco do gráfico.
export const MAIN = '11111111-1111-4111-8111-111111111111';
export const DAILY = '22222222-2222-4222-8222-222222222222';
export const SAVINGS = '33333333-3333-4333-8333-333333333333';
export const CARD = '44444444-4444-4444-8444-444444444444';
export const OLD = '55555555-5555-4555-8555-555555555555';
export const IDLE = '66666666-6666-4666-8666-666666666666';
export const SALARY = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FOOD = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const HOME = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

export const NOW_PERIOD = 'period-now';
export const OLD_PERIOD = 'period-old';

const account = (id: string, name: string, extra: Partial<Account> = {}): Account => ({
  id,
  userId: 'user',
  name,
  type: 'checking',
  closingDay: null,
  dueDay: null,
  creditLimit: null,
  openingBalance: 0,
  currentBalance: 1000,
  openingBalanceDate: null,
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

export const accounts: Account[] = [
  account(MAIN, 'Principal', {
    isDefault: true,
    openingBalanceDate: '2026-11-02T15:00:00.000Z',
  }),
  account(DAILY, 'Diária'),
  account(SAVINGS, 'Reserva', {
    type: 'savings',
    cdiPercent: 100,
    estimatedYield: 1234,
    yieldThrough: '2026-12-24T15:00:00.000Z',
  }),
  account(IDLE, 'Parada'),
  account(CARD, 'Cartão Azul', { type: 'credit_card', closingDay: 1, dueDay: 7 }),
];

const flowAccount = (accountId: string, name: string, type: 'checking' | 'savings') => ({
  accountId,
  name,
  type,
  isActive: true,
});

export const payment: MoneyFlow['billPayments'][number] = {
  accountId: MAIN,
  date: '2026-12-05T15:00:00.000Z',
  amount: 40000,
  cardId: CARD,
  cardName: 'Cartão Azul',
  dueDate: '2026-12-07T15:00:00.000Z',
};

export const flow: MoneyFlow = {
  periodId: NOW_PERIOD,
  accounts: [
    flowAccount(MAIN, 'Principal', 'checking'),
    flowAccount(DAILY, 'Diária', 'checking'),
    flowAccount(SAVINGS, 'Reserva', 'savings'),
  ],
  income: [{ accountId: MAIN, categoryId: SALARY, name: 'Salário', amount: 500000, count: 1 }],
  expenses: [
    { accountId: DAILY, categoryId: FOOD, name: 'Mercado', amount: 99875, count: 5 },
    { accountId: MAIN, categoryId: FOOD, name: 'Mercado', amount: 10000, count: 1 },
    { accountId: MAIN, categoryId: HOME, name: 'Casa', amount: 32000, count: 1 },
  ],
  transfers: [
    { fromAccountId: MAIN, toAccountId: DAILY, amount: 100000, count: 2 },
    { fromAccountId: DAILY, toAccountId: MAIN, amount: 2500, count: 1 },
    { fromAccountId: MAIN, toAccountId: SAVINGS, amount: 50000, count: 1 },
  ],
  billPayments: [payment],
};

const transfer = (id: string, from: string, to: string, amount: number, day: string): Transfer => ({
  id,
  userId: 'user',
  fromAccountId: from,
  toAccountId: to,
  amount,
  date: `${day}T15:00:00.000Z`,
  description: null,
  fromExternalId: null,
  toExternalId: null,
  idempotencyKey: null,
  createdAt: `${day}T15:00:00.000Z`,
});

export const transfers: Transfer[] = [
  transfer('t1', MAIN, DAILY, 60000, '2026-12-02'),
  transfer('t2', DAILY, MAIN, 2500, '2026-12-03'),
  transfer('t3', MAIN, SAVINGS, 50000, '2026-12-04'),
  transfer('t4', MAIN, DAILY, 40000, '2026-12-10'),
];

const transaction = (accountId: string, title: string, amount: number): Transaction => ({
  id: `${accountId}-${title}`,
  type: 'expense',
  title,
  amount,
  description: null,
  date: '2026-12-08T15:00:00.000Z',
  periodId: NOW_PERIOD,
  recurringTransactionId: null,
  accountId,
  createdAt: '2026-12-08T15:00:00.000Z',
  updatedAt: '2026-12-08T15:00:00.000Z',
  category: { id: FOOD, name: 'Mercado' } as Transaction['category'],
});

export const entriesOf = (accountId: string): Transaction[] => {
  let base = 1000;
  if (accountId === DAILY) base = 1500;
  return Array.from({ length: 6 }, (_, index) =>
    transaction(accountId, `Compra ${base - index * 100}`, base - index * 100)
  );
};

export const answer = async ({ url, params }: AxiosRequestConfig) => {
  if (url === '/accounts/') return { data: accounts };
  if (url === '/overview/money-flow') return { data: { ...flow, periodId: params.periodId } };
  if (url === '/transfers/') return { data: transfers };
  if (url === '/transactions/') return { data: entriesOf(String(params.accountId)) };
  return { data: null };
};

// Faz o papel da página: uma instância só do hook, e um bloco de conta que abre o nível dela.
export const Block = () => {
  const action = useMoneyFlowAction();
  return (
    <>
      <button type="button" onClick={() => action.open({ kind: 'account', accountId: DAILY })}>
        bloco Diária
      </button>
      <span data-testid="open-level">{action.level.kind}</span>
      <MoneyFlowSection action={action} />
    </>
  );
};
