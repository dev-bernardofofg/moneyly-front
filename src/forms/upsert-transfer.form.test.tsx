import type { Account } from '@/api/generated/types/Account';
import { Dialog } from '@/components/ui/dialog';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpsertTransferForm } from './upsert-transfer.form';

const { createMutate } = vi.hoisted(() => ({ createMutate: vi.fn() }));

vi.mock('@/api/generated/hooks/transfers/transfers', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostTransfers: () => ({ isPending: false, mutate: createMutate }),
}));
vi.mock('@/hooks/use-accounts', () => ({
  accountLabel: (account: Pick<Account, 'name'>) => account.name,
  useAccounts: () => ({
    isLoading: false,
    accounts: [
      { id: 'checking-1', name: 'Inter', type: 'checking' },
      { id: 'savings-1', name: 'Caixinha', type: 'savings' },
      { id: 'card-1', name: 'Cartão', type: 'credit_card' },
    ],
  }),
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

const renderForm = () =>
  render(
    <Dialog>
      <UpsertTransferForm />
    </Dialog>
  );

const choose = (label: string, option: string) => {
  fireEvent.keyDown(screen.getByRole('combobox', { name: label }), { key: 'Enter' });
  fireEvent.click(screen.getByRole('option', { name: option }));
};

const fillAmount = () =>
  fireEvent.change(screen.getByLabelText('Valor'), { target: { value: '150000' } });

beforeEach(() => createMutate.mockClear());

afterEach(cleanup);

describe('UpsertTransferForm', () => {
  it('offers checking and savings accounts but not credit cards', () => {
    renderForm();

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'De' }), { key: 'Enter' });

    expect(screen.getByRole('option', { name: 'Inter' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Caixinha' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Cartão' })).not.toBeInTheDocument();
  });

  it('sends the amount in cents between the chosen accounts', async () => {
    renderForm();

    fillAmount();
    choose('De', 'Inter');
    choose('Para', 'Caixinha');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));

    await waitFor(() => expect(createMutate).toHaveBeenCalledTimes(1));
    expect(createMutate.mock.calls[0]![0].data).toMatchObject({
      fromAccountId: 'checking-1',
      toAccountId: 'savings-1',
      amount: 150000,
    });
  });

  it('refuses the same account on both sides', async () => {
    renderForm();

    fillAmount();
    choose('De', 'Inter');
    choose('Para', 'Inter');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));

    expect(await screen.findByText('Escolha contas diferentes')).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });
});
