import type { RecurringTransactionListItem } from '@/api/generated';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RecurringTransactionTable } from './recurring-transaction.table';

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  invalidate: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries: mocks.invalidate } }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock('@/forms/upsert-transaction-recurring.form', () => ({
  UpsertTransactionRecurringForm: () => null,
}));

const recurring = (
  overrides: Partial<RecurringTransactionListItem> = {}
): RecurringTransactionListItem => ({
  id: 'rent',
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
  description: null,
  idempotencyKey: null,
  statementKey: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  lastPayment: null,
  ...overrides,
});

const names = {
  categoryNames: new Map([['category-1', 'Contas']]),
  accountNames: new Map([['account-1', 'Conta Azul']]),
  defaultAccountId: 'account-1',
};

const salary = recurring({
  id: 'salary',
  type: 'income',
  title: 'Salário fictício',
  amount: 500000,
});
const paused = recurring({
  id: 'gym',
  title: 'Academia',
  amount: 9000,
  isActive: false,
  nextExecution: '2026-12-02T03:00:00.000Z',
  dayOfMonth: 2,
});
const finished = recurring({
  id: 'sofa',
  title: 'Sofá',
  amount: 20000,
  isActive: false,
  totalInstallments: 3,
  executedInstallments: 3,
});

const onHighlight = vi.fn();

const renderTable = (
  items: RecurringTransactionListItem[] = [recurring()],
  selectedDay: string | null = null
) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RecurringTransactionTable
        recurringTransactions={items}
        names={names}
        isLoading={false}
        selectedDay={selectedDay}
        onHighlight={onHighlight}
        tableOptions={{ pagination: { page: 1, limit: 100, total: items.length, totalPages: 1 } }}
        onPaginationChange={vi.fn()}
      />
    </QueryClientProvider>
  );

const table = () => within(screen.getByRole('table'));
const card = () => within(screen.getAllByRole('list')[0]!);
const rowOf = (title: string) => table().getByText(title).closest('tr')!;
const amountButton = () => table().getByRole('button', { name: 'Editar valor de Aluguel' });
const type = (value: string, key = 'Enter') => {
  fireEvent.click(amountButton());
  const field = table().getByRole('textbox', { name: 'Valor de Aluguel' });
  fireEvent.change(field, { target: { value } });
  fireEvent.keyDown(field, { key });
};

// A mutação só chama a API depois de um await: sem esperar, "não chamou" passa sempre.
const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-01T15:00:00.000Z');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('RecurringTransactionTable layout', () => {
  it('has the five columns', () => {
    renderTable();

    expect(
      table()
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual(['Item', 'Quando', 'Valor', 'Ativa', 'Ações']);
  });

  it('groups with the monthly total of the active ones and leaves the paused last', () => {
    renderTable([recurring(), paused, salary]);

    const text = screen.getByRole('table').textContent!.replace(/\s/g, ' ');

    expect(text).toContain('EntradasR$ 5.000,00 por mês');
    expect(text).toContain('SaídasR$ 1.500,00 por mês');
    expect(text.indexOf('Salário fictício')).toBeLessThan(text.indexOf('Aluguel'));
    expect(text.indexOf('Aluguel')).toBeLessThan(text.indexOf('Academia'));
  });

  it('shows account, schedule and next date', () => {
    renderTable();

    expect(rowOf('Aluguel')).toHaveTextContent('Conta Azul');
    expect(rowOf('Aluguel')).toHaveTextContent('Todo dia 5');
    expect(rowOf('Aluguel')).toHaveTextContent('05/12, em 4 dias');
  });

  it('counts the installment that comes next', () => {
    renderTable([recurring({ totalInstallments: 12, executedInstallments: 2 })]);

    expect(rowOf('Aluguel')).toHaveTextContent('parcela 3 de 12');
    expect(card().getByText(/parcela 3 de 12/)).toBeInTheDocument();
  });

  it('gives the phone card name, account and schedule, amount, switch and menu', () => {
    renderTable();

    expect(card().getByText('Conta Azul · todo dia 5')).toBeInTheDocument();
    expect(card().getByRole('button', { name: 'Editar valor de Aluguel' })).toBeInTheDocument();
    expect(card().getByRole('switch', { name: 'Desativar Aluguel' })).toBeInTheDocument();
    expect(card().getByRole('button', { name: 'Ações de Aluguel' })).toBeInTheDocument();
  });

  it('gives the phone card the next date under the schedule', () => {
    renderTable();

    expect(card().getByText('05/12, em 4 dias')).toBeInTheDocument();
  });

  it('says on the phone card that the occurrence was already paid', () => {
    renderTable([
      recurring({
        lastPayment: {
          occurrenceDate: '2026-12-05T03:00:00.000Z',
          date: '2026-11-28T03:00:00.000Z',
          amount: 150000,
        },
      }),
    ]);

    expect(card().getByText('paga em 28/11')).toBeInTheDocument();
  });

  it('says in words on the phone card that it is paused', () => {
    renderTable([paused]);

    expect(card().getByText('Conta Azul · todo dia 2 · pausada')).toBeInTheDocument();
  });

  it('does not edit nor reactivate finished installments', () => {
    renderTable([finished]);

    expect(screen.queryByRole('button', { name: 'Editar valor de Sofá' })).not.toBeInTheDocument();
    expect(table().getByRole('switch', { name: 'Ativar Sofá' })).toBeDisabled();
    expect(rowOf('Sofá')).toHaveTextContent('parcela 3 de 3');
    expect(rowOf('Sofá')).toHaveTextContent('concluída');
    fireEvent.keyDown(table().getByRole('button', { name: 'Ações de Sofá' }), { key: 'Enter' });
    expect(screen.queryByRole('menuitem', { name: 'Editar' })).not.toBeInTheDocument();
  });
});

describe('RecurringTransactionTable amount', () => {
  it('sends only the new amount and shows it while saving', async () => {
    mocks.request.mockReturnValue(new Promise(() => {}));
    renderTable();

    type('1800,00');

    await waitFor(() => expect(amountButton()).toHaveAttribute('aria-busy', 'true'));
    expect(amountButton()).toHaveTextContent('1.800,00');
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        method: 'PUT',
        url: '/recurring-transactions/rent',
        data: { amount: 180000 },
      })
    );
  });

  it('refreshes the recurring data after saving', async () => {
    mocks.request.mockResolvedValue({});
    renderTable();

    type('1800,00');

    await waitFor(() => expect(mocks.invalidate).toHaveBeenCalled());
  });

  it('warns and brings the old amount back when the API fails', async () => {
    mocks.request.mockRejectedValue({ data: { error: 'Não deu' } });
    renderTable();

    type('1800,00');

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Não deu', expect.anything()));
    await waitFor(() => expect(amountButton()).not.toHaveAttribute('aria-busy', 'true'));
    expect(amountButton()).toHaveTextContent('1.500,00');
  });

  it('sends nothing on Escape or with an empty value', async () => {
    renderTable();

    type('1800,00', 'Escape');
    type('');
    await flush();

    expect(mocks.request).not.toHaveBeenCalled();
  });
});

describe('RecurringTransactionTable switch', () => {
  it.each([
    [recurring(), 'Desativar Aluguel', 'deactivate', 'Transação recorrente desativada'],
    [paused, 'Ativar Academia', 'reactivate', 'Transação recorrente ativada'],
  ])('calls the API from %#', async (item, label, action, message) => {
    mocks.request.mockResolvedValue({});
    renderTable([item]);

    fireEvent.click(table().getByRole('switch', { name: label }));

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith(message));
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        url: `/recurring-transactions/${item.id}/${action}`,
      })
    );
    expect(mocks.invalidate).toHaveBeenCalled();
  });
});

describe('RecurringTransactionTable highlight', () => {
  const marked = 'bg-primary-strong/10';

  it('marks the rows that fall on the chosen day, on the table and on the card', () => {
    renderTable([recurring(), salary, paused], '2026-12-05');

    expect(rowOf('Aluguel')).toHaveClass(marked);
    expect(rowOf('Salário fictício')).toHaveClass(marked);
    expect(rowOf('Academia')).not.toHaveClass(marked);
    expect(card().getByText('Aluguel').closest('li')).toHaveClass(marked);
  });

  it('marks nothing without a chosen day', () => {
    renderTable();

    expect(rowOf('Aluguel')).not.toHaveClass(marked);
  });

  it('tells which row the pointer is on', () => {
    renderTable();

    fireEvent.mouseEnter(rowOf('Aluguel'));
    expect(onHighlight).toHaveBeenLastCalledWith('rent');

    fireEvent.mouseLeave(rowOf('Aluguel'));
    expect(onHighlight).toHaveBeenLastCalledWith(null);
  });

  it('tells which row has the focus, and lets go only when it leaves the row', () => {
    renderTable();
    const toggle = table().getByRole('switch', { name: 'Desativar Aluguel' });

    amountButton().focus();
    expect(onHighlight).toHaveBeenLastCalledWith('rent');

    toggle.focus();
    expect(onHighlight).toHaveBeenLastCalledWith('rent');
    expect(onHighlight).not.toHaveBeenCalledWith(null);

    toggle.blur();
    expect(onHighlight).toHaveBeenLastCalledWith(null);
  });
});

describe('RecurringTransactionTable description', () => {
  const described = recurring({ description: 'Combinado com o proprietário' });

  it('shows the description in the phone card, where there is no hover or popover', () => {
    renderTable([described]);

    expect(screen.getAllByText('Combinado com o proprietário')).toHaveLength(1);
  });

  it('opens the description from the button of the wide table', () => {
    renderTable([described]);

    fireEvent.click(screen.getByRole('button', { name: 'Ver descrição' }));

    expect(screen.getAllByText('Combinado com o proprietário')).toHaveLength(2);
  });

  it('offers no description button when there is no description', () => {
    renderTable();

    expect(screen.queryByRole('button', { name: 'Ver descrição' })).not.toBeInTheDocument();
  });
});
