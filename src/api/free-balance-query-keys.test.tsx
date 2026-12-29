import { getGetAccountsQueryKey } from '@/api/generated/hooks/accounts/accounts';
import {
  getGetOverviewForecastQueryKey,
  getGetOverviewCardBillsQueryKey,
  getGetOverviewMoneyFlowQueryKey,
  getGetOverviewInsightsQueryKey,
  getGetOverviewInsightsPlacesQueryKey,
} from '@/api/generated/hooks/overview/overview';
import type { RecurringTransactionListItem } from '@/api/generated';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import type { CardBills } from '@/api/generated/types/CardBills';
import AccountsPage from '@/app/(routes)/(private)/accounts/page';
import { BillPaymentStatus } from '@/components/cards/bill-payment-status';
import { SubscriptionRow } from '@/app/(routes)/(private)/insights/subscription-row';
import { RecurringRowMenu } from '@/app/(routes)/(private)/recurring-transactions/recurring-row-menu';
import { RecurringTransactionTable } from '@/app/(routes)/(private)/recurring-transactions/recurring-transaction.table';
import { TransactionTable } from '@/app/(routes)/(private)/transactions/transaction.table';
import { SidebarProvider } from '@/components/ui/sidebar';
import type { IMutation } from '@/types/api.type';
import { queryClient as sharedClient } from '@/contexts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IBaseTableOptions } from '@/types/components-tables.type';

const { mutations, capture } = vi.hoisted(() => {
  const mutations: Record<string, IMutation> = {};
  const capture = (name: string) => (options: IMutation) => {
    mutations[name] = options;
    return { mutate: vi.fn(), isPending: false };
  };
  return { mutations, capture };
});

vi.mock('@/api/generated/hooks/accounts/accounts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetAccounts: () => ({ data: { data: [] }, isLoading: false, isError: false }),
  useDeleteAccountsId: capture('deleteAccount'),
  usePostAccountsIdBillPayment: capture('markPaid'),
  useDeleteAccountsIdBillPaymentDueDate: capture('unmarkPaid'),
}));
vi.mock(
  '@/api/generated/hooks/recurring-transactions/recurring-transactions',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    usePatchRecurringTransactionsIdDeactivate: capture('deactivate'),
    usePatchRecurringTransactionsIdReactivate: capture('activate'),
    useDeleteRecurringTransactionsId: capture('removeRecurring'),
    usePostRecurringTransactionsFromSubscription: capture('convert'),
  })
);
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useDeleteTransactionsId: capture('deleteTransaction'),
}));
vi.mock('@/components/layout/period-navigator-wrapper', () => ({
  PeriodNavigatorWrapper: () => null,
}));
vi.mock('@/components/layout/header', () => ({ Header: () => null }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: null, periods: [] }),
}));
vi.mock('@/forms/upsert-transaction.form', () => ({ UpsertTransactionForm: () => null }));
vi.mock('@/forms/upsert-transaction-recurring.form', () => ({
  UpsertTransactionRecurringForm: () => null,
}));

const renderWith = (client: QueryClient, ui: ReactNode) =>
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);

const expectFreeBalanceRefreshed = (client: QueryClient, invalidate: () => void) => {
  const spy = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();

  invalidate();

  const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
  for (const key of freeBalanceQueryKeys()) expect(keys).toContainEqual(key);
};

const keysRefreshedBy = (client: QueryClient, invalidate: () => void) => {
  const spy = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
  spy.mockClear();

  invalidate();

  return spy.mock.calls.map(([filters]) => filters?.queryKey);
};

const bill = {
  accountId: 'card',
  dueDate: '2026-10-05T03:00:00.000Z',
  payment: null,
  total: 100,
} as CardBills['bills'][number];

const tableOptions = {
  tableOptions: { pagination: { pageIndex: 0, pageSize: 10 } },
  onPaginationChange: vi.fn(),
} as unknown as IBaseTableOptions;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('freeBalanceQueryKeys', () => {
  it('covers the forecast and the accounts', () => {
    expect(freeBalanceQueryKeys()).toContainEqual(getGetOverviewForecastQueryKey());
    expect(freeBalanceQueryKeys()).toContainEqual(getGetAccountsQueryKey());
  });
});

describe('mutations that move the Saldo Livre', () => {
  it('marking and unmarking a bill', () => {
    const client = new QueryClient();
    renderWith(client, <BillPaymentStatus bill={bill} />);

    expectFreeBalanceRefreshed(client, () => mutations.markPaid!.mutation.onSuccess(null as never));
    expectFreeBalanceRefreshed(client, () =>
      mutations.unmarkPaid!.mutation.onSuccess(null as never)
    );
  });

  it('marking and unmarking a bill, without the money flow: it only has what the statement paid', () => {
    const client = new QueryClient();
    renderWith(client, <BillPaymentStatus bill={bill} />);

    for (const name of ['markPaid', 'unmarkPaid']) {
      const keys = keysRefreshedBy(client, () =>
        mutations[name]!.mutation.onSuccess(null as never)
      );
      expect(keys).toContainEqual(getGetOverviewCardBillsQueryKey());
      expect(keys).not.toContainEqual(getGetOverviewMoneyFlowQueryKey());
    }
  });

  it('changing a recurrence', () => {
    render(
      <QueryClientProvider client={sharedClient}>
        <RecurringTransactionTable
          recurringTransactions={[]}
          names={{ categoryNames: new Map(), accountNames: new Map() }}
          isLoading={false}
          {...tableOptions}
        />
        <RecurringRowMenu
          item={
            { id: 'r1', title: 'Exemplo', totalInstallments: null } as RecurringTransactionListItem
          }
        />
      </QueryClientProvider>
    );

    for (const name of ['deactivate', 'activate', 'removeRecurring']) {
      expectFreeBalanceRefreshed(sharedClient, () =>
        mutations[name]!.mutation.onSuccess(null as never)
      );
    }
  });

  it('deleting a transaction', () => {
    render(
      <QueryClientProvider client={sharedClient}>
        <TransactionTable
          transactions={[]}
          isLoading={false}
          sort="date"
          onSortChange={vi.fn()}
          onRowLeave={vi.fn()}
          {...tableOptions}
        />
      </QueryClientProvider>
    );

    expectFreeBalanceRefreshed(sharedClient, () =>
      mutations.deleteTransaction!.mutation.onSuccess(null as never)
    );
  });

  it('removing an account', () => {
    const client = new QueryClient();
    renderWith(
      client,
      <NuqsTestingAdapter>
        <SidebarProvider>
          <AccountsPage />
        </SidebarProvider>
      </NuqsTestingAdapter>
    );

    expectFreeBalanceRefreshed(client, () =>
      mutations.deleteAccount!.mutation.onSuccess(null as never)
    );
    const keys = keysRefreshedBy(client, () =>
      mutations.deleteAccount!.mutation.onSuccess(null as never)
    );
    expect(keys).toContainEqual(getGetOverviewMoneyFlowQueryKey());
    // A conta que sai muda o que vale para comparar.
    expect(keys).toContainEqual(getGetOverviewInsightsQueryKey());
    expect(keys).toContainEqual(getGetOverviewInsightsPlacesQueryKey());
  });

  it('turning a subscription into a recurrence', () => {
    const client = new QueryClient();
    renderWith(
      client,
      <SubscriptionRow
        candidate={{
          title: 'Spotify',
          categoryId: 'c1',
          categoryName: 'Streaming',
          averageAmount: 1990,
          occurrences: 3,
          cadence: 'monthly',
          firstDate: '2026-08-01T03:00:00.000Z',
          lastDate: '2026-10-01T03:00:00.000Z',
          nextEstimatedDate: '2026-11-01T03:00:00.000Z',
          monthlyCost: 1990,
        }}
      />
    );

    expectFreeBalanceRefreshed(client, () =>
      mutations.convert!.mutation.onSuccess({
        data: { nextExecution: '2026-11-01T03:00:00.000Z' },
      } as never)
    );
  });
});
