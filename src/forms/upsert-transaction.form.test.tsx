import type { TransactionListItem } from '@/api/generated';
import { Dialog } from '@/components/ui/dialog';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpsertTransactionForm } from './upsert-transaction.form';

const { updateMutate } = vi.hoisted(() => ({ updateMutate: vi.fn() }));

vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostTransactionsCreate: () => ({ isPending: false, mutate: vi.fn() }),
  usePutTransactionsId: () => ({ isPending: false, mutate: updateMutate }),
}));
vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({
    isLoading: false,
    data: { data: [{ id: 'c1', name: 'Salário' }] },
  }),
}));
vi.mock(
  '@/api/generated/hooks/recurring-transactions/recurring-transactions',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useGetRecurringTransactions: () => ({
      data: {
        data: [{ id: 'r1', isActive: true, type: 'income', frequency: 'monthly', amount: 500000 }],
      },
    }),
  })
);
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ isLoading: false, postableOptions: [{ label: 'Inter', value: 'a1' }] }),
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

const transaction = {
  id: 't1',
  title: 'Pagamento',
  type: 'income',
  amount: 500000,
  category: { id: 'c1', name: 'Salário' },
  accountId: 'a1',
  description: null,
  date: '2026-09-05T03:00:00.000Z',
  recurringTransactionId: null,
  tags: ['viagem'],
} as unknown as TransactionListItem;

const renderForm = (edited: TransactionListItem = transaction) =>
  render(
    <Dialog>
      <UpsertTransactionForm transaction={edited} />
    </Dialog>
  );

const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Atualizar transação' }));

const sentData = () => updateMutate.mock.calls[0]![0].data;

beforeEach(() => updateMutate.mockClear());

afterEach(cleanup);

describe('UpsertTransactionForm editing', () => {
  it('sends the amount in cents and leaves an unchanged account out', async () => {
    renderForm();

    fireEvent.change(screen.getByLabelText('Valor'), { target: { value: '123456' } });
    submit();

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(sentData()).toMatchObject({ amount: 123456, category: 'c1', description: '' });
    expect(sentData().accountId).toBeUndefined();
    expect(sentData()).not.toHaveProperty('recurringTransactionId');
  });

  it('sends the tags, with the text left in the field', async () => {
    renderForm();

    fireEvent.change(screen.getByLabelText('Tags'), { target: { value: 'Praia' } });
    fireEvent.blur(screen.getByLabelText('Tags'));
    submit();

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(sentData().tags).toEqual(['viagem', 'praia']);
  });

  it('links the income to the salary when marked', async () => {
    renderForm();

    fireEvent.click(screen.getByLabelText('É meu salário'));
    submit();

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(sentData().recurringTransactionId).toBe('r1');
  });

  it('keeps the hidden category selected', async () => {
    renderForm({ ...transaction, category: { id: 'h1', name: 'Lazer' } } as TransactionListItem);

    expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveTextContent('Lazer (oculta)');
    submit();

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(sentData().category).toBe('h1');
  });
});
