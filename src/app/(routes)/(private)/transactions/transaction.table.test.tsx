import type { TransactionListItem } from '@/api/generated';
import type {
  IPatchTransactionInput,
  ITransactionTableProps,
} from '@/types/routes-transactions.type';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TransactionTable } from './transaction.table';
import { transactionItem } from './transaction.table.fixtures';

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  toastError: vi.fn(),
  onRowLeave: vi.fn(),
  onSortChange: vi.fn(),
}));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/lib/toast', () => ({ toastError: mocks.toastError }));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ nameById: new Map([['a1', 'Nubank']]) }),
}));
vi.mock('@/forms/upsert-transaction.form', () => ({ UpsertTransactionForm: () => null }));
vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({
    data: {
      data: [
        { id: 'c1', name: 'Compras' },
        { id: 'c2', name: 'Lazer' },
      ],
    },
  }),
}));

const renderTable = (
  transactions: TransactionListItem[],
  props: Partial<ITransactionTableProps> = {}
) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <TransactionTable
          transactions={transactions}
          isLoading={false}
          tableOptions={{ pagination: { page: 1, limit: 10, total: transactions.length } }}
          sort="date"
          onSortChange={mocks.onSortChange}
          onRowLeave={mocks.onRowLeave}
          {...props}
        />
      </TooltipProvider>
    </QueryClientProvider>
  );

const table = () => within(screen.getByRole('table'));
const row = (index = 0) => within(table().getAllByRole('row')[index + 1]!);
const cards = () => screen.getAllByRole('list')[0]!;
const sent = (): IPatchTransactionInput[] =>
  mocks.request.mock.calls.map(([config]) => config.data);

const openMenu = (name: string) =>
  fireEvent.keyDown(row().getByRole('button', { name }), { key: 'Enter' });

beforeEach(() => {
  mocks.request.mockResolvedValue({ data: {} });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('TransactionTable columns', () => {
  it('shows the clean name with the installment and the recurrence beside it', () => {
    renderTable([
      transactionItem({ installment: { number: 1, total: 5 }, recurringTransactionId: 'r1' }),
    ]);

    expect(row().getByText('Loja Azul')).toBeInTheDocument();
    expect(row().getByText('1 de 5')).toBeInTheDocument();
    expect(row().getByText('Recorrente')).toBeInTheDocument();
  });

  it('opens the description and the original title of the statement', () => {
    renderTable([transactionItem({ description: 'Presente' })]);

    fireEvent.click(row().getByRole('button', { name: 'Ver detalhes' }));

    expect(screen.getAllByText('Presente').length).toBeGreaterThan(1);
    expect(screen.getByText('LOJA AZUL')).toBeInTheDocument();
  });

  it('has no details button when there is nothing else to tell', () => {
    renderTable([transactionItem({ title: 'Loja Azul' })]);

    expect(row().queryByRole('button', { name: 'Ver detalhes' })).not.toBeInTheDocument();
  });

  it('shows how it was paid below the account', () => {
    renderTable([transactionItem({ paymentMethod: 'pix' })]);

    expect(row().getByText('Nubank')).toBeInTheDocument();
    expect(row().getByText('Pix')).toBeInTheDocument();
  });

  it('writes the plus sign only on income, and names both for screen readers', () => {
    renderTable([
      transactionItem({ id: '1', type: 'income' }),
      transactionItem({ id: '2', type: 'expense' }),
    ]);

    expect(row(0).getAllByRole('cell').at(-2)).toHaveTextContent('Entrada de + R$ 129,90');
    expect(row(1).getAllByRole('cell').at(-2)).toHaveTextContent('Saída de R$ 129,90');
  });
});

describe('TransactionTable order', () => {
  it('announces the ordered column and asks for the other one', () => {
    renderTable([transactionItem()]);

    expect(table().getByRole('columnheader', { name: 'Data' })).toHaveAttribute(
      'aria-sort',
      'descending'
    );
    expect(table().getByRole('columnheader', { name: 'Valor' })).toHaveAttribute(
      'aria-sort',
      'none'
    );

    fireEvent.click(table().getByRole('button', { name: 'Valor' }));

    expect(mocks.onSortChange).toHaveBeenCalledWith('amount');
  });

  it('groups the phone cards by day only in the date order', () => {
    const rows = [transactionItem({ id: '1' }), transactionItem({ id: '2' })];
    const { unmount } = renderTable(rows);
    expect(within(cards()).getAllByText(/^sex, 4 dez/)).toHaveLength(1);
    unmount();

    renderTable(rows, { sort: 'amount' });

    expect(within(cards()).queryByText(/^sex, 4 dez/)).not.toBeInTheDocument();
    expect(within(cards()).getAllByText(/^4 dez/)).toHaveLength(2);
  });
});

describe('TransactionTable category', () => {
  const TRIGGER = 'Categoria de Loja Azul: Compras';

  it('saves the chosen category right away, sending nothing else', async () => {
    renderTable([transactionItem()]);

    openMenu(TRIGGER);
    expect(screen.getByRole('menuitemradio', { name: 'Compras' })).toBeChecked();
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Lazer' }));

    await waitFor(() => expect(sent()).toEqual([{ category: 'c2' }]));
    expect(mocks.onRowLeave).not.toHaveBeenCalled();
  });

  it('shows the new category as busy while it is being saved', async () => {
    mocks.request.mockReturnValue(new Promise(() => {}));
    renderTable([transactionItem()]);

    openMenu(TRIGGER);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Lazer' }));

    const trigger = await row().findByRole('button', { name: 'Categoria de Loja Azul: Lazer' });
    expect(trigger).toHaveAttribute('aria-busy', 'true');
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('goes back to the previous category and warns when saving fails', async () => {
    mocks.request.mockRejectedValue(new Error('offline'));
    renderTable([transactionItem()]);

    openMenu(TRIGGER);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Lazer' }));

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledTimes(1));
    expect(await row().findByRole('button', { name: TRIGGER })).toBeInTheDocument();
  });

  it('does not save the category it already has', () => {
    renderTable([transactionItem()]);

    openMenu(TRIGGER);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Compras' }));

    expect(mocks.request).not.toHaveBeenCalled();
  });

  it('hands the focus over when the row leaves a list filtered by category', async () => {
    renderTable([transactionItem()], { categoryFilter: 'c1' });

    row().getByRole('button', { name: TRIGGER }).focus();
    openMenu(TRIGGER);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Lazer' }));

    await waitFor(() => expect(mocks.onRowLeave).toHaveBeenCalledTimes(1));
  });
});

describe('TransactionTable tags', () => {
  const open = (name: string) => fireEvent.click(row().getByRole('button', { name }));
  const field = () => screen.getByLabelText('Tags');

  it('shows two tags and how many are left', () => {
    renderTable([transactionItem({ tags: ['viagem', 'praia', 'reembolso'] })]);

    const trigger = row().getByRole('button', {
      name: 'Tags de Loja Azul: viagem, praia, reembolso',
    });
    expect(trigger).toHaveTextContent('viagempraia+1');
  });

  it('saves when it closes, with the text still in the field', async () => {
    renderTable([transactionItem({ tags: ['viagem'] })]);

    open('Tags de Loja Azul: viagem');
    fireEvent.change(field(), { target: { value: 'Praia' } });
    open('Tags de Loja Azul: viagem');

    await waitFor(() => expect(sent()).toEqual([{ tags: ['viagem', 'praia'] }]));
  });

  it('drops the unfinished text on Escape and keeps the tags already added', async () => {
    renderTable([transactionItem()]);

    open('Pôr tag em Loja Azul');
    fireEvent.change(field(), { target: { value: 'viagem,pra' } });
    fireEvent.keyDown(field(), { key: 'Escape' });

    await waitFor(() => expect(sent()).toEqual([{ tags: ['viagem'] }]));
  });

  it('saves nothing when nothing changed', () => {
    renderTable([transactionItem({ tags: ['viagem'] })]);

    open('Tags de Loja Azul: viagem');
    fireEvent.keyDown(field(), { key: 'Escape' });

    expect(mocks.request).not.toHaveBeenCalled();
  });

  it('warns and goes back to the saved tags when saving fails', async () => {
    mocks.request.mockRejectedValue(new Error('offline'));
    renderTable([transactionItem()]);

    open('Pôr tag em Loja Azul');
    fireEvent.change(field(), { target: { value: 'viagem,' } });
    fireEvent.keyDown(field(), { key: 'Escape' });

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledTimes(1));
    expect(await row().findByRole('button', { name: 'Pôr tag em Loja Azul' })).toBeInTheDocument();
  });

  it('writes the tags in the phone card', () => {
    renderTable([transactionItem({ tags: ['viagem', 'praia'] })]);

    expect(within(cards()).getByText('#viagem #praia')).toBeInTheDocument();
  });
});
