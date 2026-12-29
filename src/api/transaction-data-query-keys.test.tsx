import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getGetOverviewCardBillsHistoryQueryKey,
  getGetOverviewCardBillsQueryKey,
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
  getGetOverviewMoneyFlowQueryKey,
} from '@/api/generated/hooks/overview/overview';
import {
  getGetRecurringTransactionsQueryKey,
  getGetRecurringTransactionsSuggestionsQueryKey,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import {
  getGetTransactionsQueryKey,
  getGetTransactionsSummaryQueryKey,
} from '@/api/generated/hooks/transactions/transactions';
import { getGetUserFinancialPeriodsQueryKey } from '@/api/generated/hooks/user/user';
import { transactionDataQueryKeys } from '@/api/transaction-data-query-keys';
import { TransactionTable } from '@/app/(routes)/(private)/transactions/transaction.table';
import { queryClient } from '@/contexts';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import { UpsertTransactionForm } from '@/forms/upsert-transaction.form';
import { Dialog } from '@/components/ui/dialog';
import type { IBaseTableOptions } from '@/types/components-tables.type';
import type { IMutation } from '@/types/api.type';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const captured = vi.hoisted(() => ({
  deleteTransaction: undefined as IMutation | undefined,
  formKeys: [] as (readonly (readonly unknown[])[])[],
}));

vi.mock('@/hooks/use-upsert-dialog', async () => {
  const actual = await vi.importActual<typeof import('@/hooks/use-upsert-dialog')>(
    '@/hooks/use-upsert-dialog'
  );
  return {
    useUpsertDialog: (options: Parameters<typeof actual.useUpsertDialog>[0]) => {
      captured.formKeys.push(options.invalidateKeys);
      return actual.useUpsertDialog(options);
    },
  };
});
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useDeleteTransactionsId: (options: IMutation) => {
    captured.deleteTransaction = options;
    return { mutate: vi.fn(), isPending: false };
  },
  usePostTransactionsCreate: () => ({ mutate: vi.fn(), isPending: false }),
  usePutTransactionsId: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/api/generated/hooks/accounts/accounts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetAccounts: () => ({ data: { data: [] }, isLoading: false, isError: false }),
  usePostAccounts: () => ({ mutate: vi.fn(), isPending: false }),
  usePutAccountsId: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/api/generated/hooks/categories/categories', () => ({
  useGetCategories: () => ({ data: { data: [] }, isLoading: false }),
}));
vi.mock(
  '@/api/generated/hooks/recurring-transactions/recurring-transactions',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useGetRecurringTransactions: () => ({ data: { data: [] } }),
  })
);
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

const EVERY_KEY = [
  getGetTransactionsQueryKey(),
  getGetTransactionsSummaryQueryKey(),
  getGetOverviewInsightsQueryKey(),
  getGetOverviewInsightsPlacesQueryKey(),
  getGetUserFinancialPeriodsQueryKey(),
  getGetOverviewCardBillsQueryKey(),
  getGetOverviewCardBillsHistoryQueryKey(),
  getGetOverviewMoneyFlowQueryKey(),
  getGetRecurringTransactionsQueryKey(),
  getGetRecurringTransactionsSuggestionsQueryKey(),
  ...freeBalanceQueryKeys(),
];

const tableOptions = {
  tableOptions: { pagination: { pageIndex: 0, pageSize: 10 } },
  onPaginationChange: vi.fn(),
} as unknown as IBaseTableOptions;

afterEach(() => {
  cleanup();
  captured.formKeys = [];
  vi.restoreAllMocks();
});

describe('transactionDataQueryKeys', () => {
  it('covers bills, spending, periods, transactions, the money flow, the recurring data and the free balance', () => {
    for (const key of EVERY_KEY) expect(transactionDataQueryKeys()).toContainEqual(key);
  });
});

describe('everything a transaction can change is refreshed', () => {
  it('when a transaction is created or edited', () => {
    render(
      <Dialog>
        <UpsertTransactionForm />
      </Dialog>
    );

    for (const key of EVERY_KEY) expect(captured.formKeys[0]).toContainEqual(key);
  });

  it('when a transaction is deleted', () => {
    const spy = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
    render(
      <QueryClientProvider client={queryClient}>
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

    captured.deleteTransaction!.mutation.onSuccess(null as never);

    const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
    for (const key of EVERY_KEY) expect(keys).toContainEqual(key);
  });

  it('when the closing or due day of a card moves its purchases between bills', () => {
    render(
      <Dialog>
        <UpsertAccountForm />
      </Dialog>
    );

    for (const key of EVERY_KEY) expect(captured.formKeys[0]).toContainEqual(key);
  });
});
