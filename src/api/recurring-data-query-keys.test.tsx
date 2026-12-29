import type { RecurringTransactionListItem } from '@/api/generated';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
} from '@/api/generated/hooks/overview/overview';
import {
  getGetRecurringTransactionsQueryKey,
  getGetRecurringTransactionsSuggestionsQueryKey,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { getGetTransactionsSubscriptionsQueryKey } from '@/api/generated/hooks/transactions/transactions';
import { SubscriptionRow } from '@/app/(routes)/(private)/insights/subscription-row';
import { RecurringRowAmount } from '@/app/(routes)/(private)/recurring-transactions/recurring-row-amount';
import { RecurringRowMenu } from '@/app/(routes)/(private)/recurring-transactions/recurring-row-menu';
import { RecurringTransactionTable } from '@/app/(routes)/(private)/recurring-transactions/recurring-transaction.table';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';
import { Dialog } from '@/components/ui/dialog';
import { queryClient } from '@/contexts';
import type { IMutation } from '@/types/api.type';
import type { IBaseTableOptions } from '@/types/components-tables.type';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mutations, capture, formKeys } = vi.hoisted(() => {
  const mutations: Record<string, IMutation> = {};
  const capture = (name: string) => (options: IMutation) => {
    mutations[name] = options;
    return { mutate: vi.fn(), isPending: false };
  };
  const formKeys: (readonly (readonly unknown[])[])[] = [];
  return { mutations, capture, formKeys };
});

vi.mock('@/hooks/use-upsert-dialog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/use-upsert-dialog')>();
  return {
    useUpsertDialog: (options: Parameters<typeof actual.useUpsertDialog>[0]) => {
      formKeys.push(options.invalidateKeys);
      return actual.useUpsertDialog(options);
    },
  };
});
vi.mock(
  '@/api/generated/hooks/recurring-transactions/recurring-transactions',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    usePostRecurringTransactions: capture('create'),
    usePutRecurringTransactionsId: capture('update'),
    usePatchRecurringTransactionsIdDeactivate: capture('deactivate'),
    usePatchRecurringTransactionsIdReactivate: capture('activate'),
    useDeleteRecurringTransactionsId: capture('remove'),
    usePostRecurringTransactionsFromSubscription: capture('convert'),
  })
);
vi.mock('@/api/generated/hooks/categories/categories', () => ({
  useGetCategories: () => ({ data: { data: [] }, isLoading: false }),
}));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ accounts: [], postableOptions: [], isLoading: false }),
}));

// O que o previsto muda: a tela Gastos, o Saldo Livre, a lista e as sugestões.
const EVERY_KEY = [
  getGetRecurringTransactionsQueryKey(),
  getGetRecurringTransactionsSuggestionsQueryKey(),
  getGetTransactionsSubscriptionsQueryKey(),
  getGetOverviewInsightsQueryKey(),
  getGetOverviewInsightsPlacesQueryKey(),
  ...freeBalanceQueryKeys(),
];

const tableOptions = {
  tableOptions: { pagination: { pageIndex: 0, pageSize: 10 } },
  onPaginationChange: vi.fn(),
} as unknown as IBaseTableOptions;

const item = {
  id: 'r1',
  title: 'Exemplo',
  totalInstallments: null,
} as RecurringTransactionListItem;

const show = (ui: ReactNode) =>
  render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);

const expectRefreshed = (name: string) => {
  const spy = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
  spy.mockClear();

  mutations[name]!.mutation.onSuccess({
    data: { nextExecution: '2026-11-01T03:00:00.000Z' },
  } as never);

  const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
  for (const key of EVERY_KEY) expect(keys).toContainEqual(key);
};

afterEach(() => {
  cleanup();
  formKeys.length = 0;
  vi.restoreAllMocks();
});

describe('everything that changes the recurring forecast refreshes it', () => {
  it('turning a subscription into a recurrence', () => {
    show(
      <SubscriptionRow
        candidate={{
          title: 'Streaming Exemplo',
          categoryId: 'c1',
          categoryName: 'Lazer',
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

    expectRefreshed('convert');
  });

  it.each(['deactivate', 'activate'])('%s on the recurrences table', (name) => {
    show(
      <RecurringTransactionTable
        recurringTransactions={[]}
        names={{ categoryNames: new Map(), accountNames: new Map() }}
        isLoading={false}
        {...tableOptions}
      />
    );

    expectRefreshed(name);
  });

  it('removing from the row menu', () => {
    show(<RecurringRowMenu item={item} />);

    expectRefreshed('remove');
  });

  it('editing the amount in the row', () => {
    show(<RecurringRowAmount item={item} />);

    expectRefreshed('update');
  });

  it('creating or editing a recurrence', () => {
    show(
      <Dialog>
        <UpsertTransactionRecurringForm />
      </Dialog>
    );

    for (const key of EVERY_KEY) expect(formKeys[0]).toContainEqual(key);
  });
});
