import type { RecurringTransactionListItem } from '@/api/generated';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecurringRowMenu } from './recurring-row-menu';

const mocks = vi.hoisted(() => ({ request: vi.fn(), invalidate: vi.fn(), success: vi.fn() }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries: mocks.invalidate } }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: vi.fn() } }));
vi.mock('@/forms/upsert-transaction-recurring.form', () => ({
  UpsertTransactionRecurringForm: () => <p>formulário completo</p>,
}));

const item = (overrides: Partial<RecurringTransactionListItem> = {}) =>
  ({
    id: 'recurring-1',
    title: 'Aluguel',
    totalInstallments: null,
    executedInstallments: 0,
    ...overrides,
  }) as RecurringTransactionListItem;

const renderMenu = (overrides: Partial<RecurringTransactionListItem> = {}) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RecurringRowMenu item={item(overrides)} />
    </QueryClientProvider>
  );

const trigger = () => screen.getByRole('button', { name: 'Ações de Aluguel' });
const choose = (name: string) => {
  trigger().focus();
  fireEvent.keyDown(trigger(), { key: 'Enter' });
  fireEvent.click(screen.getByRole('menuitem', { name }));
};

// A mutação só chama a API depois de um await: sem esperar, "não chamou" passa sempre.
const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('RecurringRowMenu', () => {
  it('opens the full form and returns the focus to the button when it closes', async () => {
    renderMenu();

    choose('Editar');

    const dialog = screen.getByRole('dialog', { name: 'Editar recorrente' });
    expect(dialog).toHaveTextContent('formulário completo');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: 'Escape' });

    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('removes only after the confirmation', async () => {
    mocks.request.mockResolvedValue({});
    renderMenu();

    choose('Remover');
    expect(screen.getByRole('dialog', { name: 'Remover recorrente' })).toBeInTheDocument();
    await flush();
    expect(mocks.request).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() =>
      expect(mocks.success).toHaveBeenCalledWith('Transação recorrente removida')
    );
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'DELETE', url: '/recurring-transactions/recurring-1' })
    );
    expect(mocks.invalidate).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('removes nothing when the person cancels', async () => {
    renderMenu();

    choose('Remover');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it('offers no edit for finished installments', () => {
    renderMenu({ totalInstallments: 3, executedInstallments: 3 });

    fireEvent.keyDown(trigger(), { key: 'Enter' });

    expect(screen.getAllByRole('menuitem').map((entry) => entry.textContent)).toEqual(['Remover']);
  });
});
