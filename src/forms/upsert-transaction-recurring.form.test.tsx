import type { Category, RecurringTransaction } from '@/api/generated';
import { Dialog } from '@/components/ui/dialog';
import type { IHiddenCategoriesMockState } from '@/types/forms.type';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpsertTransactionRecurringForm } from './upsert-transaction-recurring.form';

const { updateMutate, hidden } = vi.hoisted(() => ({
  updateMutate: vi.fn(),
  hidden: { isLoading: true } as IHiddenCategoriesMockState,
}));

vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({ isLoading: false, data: { data: [{ id: 'c1', name: 'Mercado' }] } }),
  useGetCategoriesHidden: () => hidden,
}));
vi.mock(
  '@/api/generated/hooks/recurring-transactions/recurring-transactions',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    usePostRecurringTransactions: () => ({ isPending: false, mutate: vi.fn() }),
    usePutRecurringTransactionsId: () => ({ isPending: false, mutate: updateMutate }),
  })
);
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ isLoading: false, postableOptions: [] }),
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

const recurring = {
  id: 'r1',
  type: 'expense',
  title: 'Cinema',
  amount: 4000,
  categoryId: 'h1',
  frequency: 'monthly',
  dayOfMonth: 5,
} as RecurringTransaction;

const form = (recurringTransaction?: RecurringTransaction) => (
  <Dialog>
    <UpsertTransactionRecurringForm recurringTransaction={recurringTransaction} />
  </Dialog>
);

const categorySelect = () => screen.getByRole('combobox', { name: 'Categoria' });

beforeEach(() => {
  updateMutate.mockClear();
  hidden.isLoading = true;
  hidden.data = undefined;
});

afterEach(cleanup);

describe('UpsertTransactionRecurringForm with a hidden category', () => {
  it('keeps the hidden category of the recurrence', async () => {
    const { rerender } = render(form(recurring));
    expect(screen.queryByRole('combobox', { name: 'Categoria' })).not.toBeInTheDocument();

    hidden.isLoading = false;
    hidden.data = { data: [{ id: 'h1', name: 'Lazer' } as Category] };
    rerender(form(recurring));

    await waitFor(() => expect(categorySelect()).toHaveTextContent('Lazer (oculta)'));
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(updateMutate.mock.calls[0]![0].data.categoryId).toBe('h1');
  });

  it('keeps the category when the hidden list is unavailable', async () => {
    hidden.isLoading = false;
    render(form(recurring));

    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(updateMutate.mock.calls[0]![0].data.categoryId).toBe('h1');
    expect(categorySelect()).toHaveTextContent('Categoria oculta');
  });

  it('does not wait for the hidden list to create a recurrence', () => {
    render(form());

    expect(categorySelect()).toBeInTheDocument();
  });
});
