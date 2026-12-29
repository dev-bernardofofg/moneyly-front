import type { RecurringTransaction } from '@/api/generated';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecurringTransactionTable } from './recurring-transaction.table';

vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries: vi.fn() } }));
vi.mock('@/forms/confirm-action', () => ({ ConfirmActionForm: () => null }));
vi.mock('@/forms/upsert-transaction-recurring.form', () => ({
  UpsertTransactionRecurringForm: () => null,
}));
vi.mock('@/components/portals/base-dialog', () => ({ BaseDialog: () => null }));
vi.mock(
  '@/api/generated/hooks/recurring-transactions/recurring-transactions',
  async (original) => ({
    ...(await original<object>()),
    useDeleteRecurringTransactionsId: () => ({ mutate: vi.fn() }),
    usePatchRecurringTransactionsIdDeactivate: () => ({ mutate: vi.fn() }),
    usePatchRecurringTransactionsIdReactivate: () => ({ mutate: vi.fn() }),
  })
);

const recurring = (description: string | null): RecurringTransaction => ({
  id: 'recurring-1',
  userId: 'user-1',
  type: 'expense',
  title: 'Aluguel',
  amount: 150000,
  categoryId: 'category-1',
  accountId: null,
  frequency: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  startDate: null,
  totalInstallments: null,
  executedInstallments: 0,
  nextExecution: '2026-12-05T03:00:00.000Z',
  isActive: true,
  description,
  idempotencyKey: null,
  statementKey: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const renderTable = (description: string | null) =>
  render(
    <RecurringTransactionTable
      recurringTransactions={[recurring(description)]}
      isLoading={false}
      tableOptions={{ pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } }}
      onPaginationChange={vi.fn()}
    />
  );

afterEach(cleanup);

describe('RecurringTransactionTable description', () => {
  it('shows the description in the phone card, where there is no hover or popover', () => {
    renderTable('Combinado com o proprietário');

    expect(screen.getAllByText('Combinado com o proprietário')).toHaveLength(1);
  });

  it('opens the description from the button of the wide table', () => {
    renderTable('Combinado com o proprietário');

    fireEvent.click(screen.getByRole('button', { name: 'Ver descrição' }));

    expect(screen.getAllByText('Combinado com o proprietário')).toHaveLength(2);
  });

  it('offers no description button when there is no description', () => {
    renderTable(null);

    expect(screen.queryByRole('button', { name: 'Ver descrição' })).not.toBeInTheDocument();
  });
});
