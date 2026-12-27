import { getGetOverviewMoneyFlowQueryKey } from '@/api/generated/hooks/overview/overview';
import type { Account } from '@/api/generated/types/Account';
import { transferQueryKeys } from '@/api/transfer-query-keys';
import { Dialog } from '@/components/ui/dialog';
import type { IMutationMockOptions } from '@/types/forms.type';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpsertTransferForm } from './upsert-transfer.form';

const { createMutate, invalidateQueries, mutationOptions } = vi.hoisted(() => ({
  createMutate: vi.fn(),
  invalidateQueries: vi.fn(),
  mutationOptions: { current: undefined as IMutationMockOptions | undefined },
}));

vi.mock('@/api/generated/hooks/transfers/transfers', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostTransfers: (options: IMutationMockOptions) => {
    mutationOptions.current = options;
    return { isPending: false, mutate: createMutate };
  },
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
  useQueryClient: () => ({ invalidateQueries }),
}));

const renderForm = (fromAccountId?: string) =>
  render(
    <Dialog>
      <UpsertTransferForm fromAccountId={fromAccountId} />
    </Dialog>
  );

const choose = (label: string, option: string) => {
  fireEvent.keyDown(screen.getByRole('combobox', { name: label }), { key: 'Enter' });
  fireEvent.click(screen.getByRole('option', { name: option }));
};

const fillAmount = () =>
  fireEvent.change(screen.getByLabelText('Valor'), { target: { value: '150000' } });

beforeEach(() => {
  createMutate.mockClear();
  invalidateQueries.mockClear();
});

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

  it('opens with the source account already chosen', () => {
    renderForm('checking-1');

    expect(screen.getByRole('combobox', { name: 'De' })).toHaveTextContent('Inter');
    expect(screen.getByRole('combobox', { name: 'Para' })).not.toHaveTextContent('Inter');
  });

  it('keeps the source account after saving', async () => {
    renderForm('checking-1');
    fillAmount();
    choose('Para', 'Caixinha');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await waitFor(() => expect(createMutate).toHaveBeenCalledTimes(1));
    expect(createMutate.mock.calls[0]![0].data.fromAccountId).toBe('checking-1');

    act(() => mutationOptions.current?.mutation?.onSuccess?.());

    expect(screen.getByRole('combobox', { name: 'De' })).toHaveTextContent('Inter');
  });

  it('refreshes the transfers and the money flow once saved', () => {
    renderForm();

    act(() => mutationOptions.current?.mutation?.onSuccess?.());

    const keys = invalidateQueries.mock.calls.map(([filters]) => filters.queryKey);
    expect(keys).toContainEqual(getGetOverviewMoneyFlowQueryKey());
    for (const key of transferQueryKeys()) expect(keys).toContainEqual(key);
  });

  describe('idempotency key', () => {
    const submit = async (calls: number) => {
      fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
      await waitFor(() => expect(createMutate).toHaveBeenCalledTimes(calls));
      return createMutate.mock.calls[calls - 1]![0].data.idempotencyKey as string;
    };

    const fillValid = () => {
      fillAmount();
      choose('De', 'Inter');
      choose('Para', 'Caixinha');
    };

    it('sends a key with the transfer', async () => {
      renderForm();
      fillValid();

      const key = await submit(1);

      expect(key.length).toBeGreaterThan(0);
    });

    it('sends the same key when the same values are submitted again after a failure', async () => {
      renderForm();
      fillValid();

      const first = await submit(1);
      const retry = await submit(2);

      expect(retry).toBe(first);
    });

    it('sends a new key when a value changes', async () => {
      renderForm();
      fillValid();
      const first = await submit(1);

      fireEvent.change(screen.getByLabelText('Valor'), { target: { value: '99900' } });
      const edited = await submit(2);

      expect(edited).not.toBe(first);
    });

    it('sends a new key for the same values once the transfer was saved', async () => {
      renderForm();
      fillValid();
      const first = await submit(1);

      act(() => mutationOptions.current?.mutation?.onSuccess?.());
      // O sucesso limpa o formulário: o usuário lança os mesmos valores de novo.
      fillValid();
      const again = await submit(2);

      expect(again).not.toBe(first);
    });
  });
});
