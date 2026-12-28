import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { Category, TransactionListItem } from '@/api/generated';
import type { useAccounts } from '@/hooks/use-accounts';
import type { IHeaderProps } from '@/types/components-layout.type';
import type { IPeriodSlotProps } from '@/types/period.type';
import type { ICardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import type { IDateRangeFilterProps } from '@/types/routes-transactions.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TransactionsPage from './page';
import { transactionItem } from './transaction.table.fixtures';

const mocks = vi.hoisted(() => ({
  header: vi.fn(),
  periodRow: vi.fn(),
  cardUnposted: 0,
  isFetching: false,
  isPlaceholderData: false,
  isLoadingError: false,
  refetch: vi.fn(),
  rows: [] as TransactionListItem[],
  total: undefined as number | undefined,
  accountOptions: [] as ReturnType<typeof useAccounts>['options'],
  accountsLoading: false,
  accountsError: false,
  accountsUnanswered: false,
  categories: [] as Pick<Category, 'id' | 'name'>[],
}));

vi.mock('@/components/layout/header', () => ({
  Header: (props: IHeaderProps) => {
    mocks.header(props);
    return <h1>{props.title}</h1>;
  },
}));
vi.mock('@/components/layout/period-row', () => ({
  PeriodRow: (props: IPeriodSlotProps) => {
    mocks.periodRow(props);
    return null;
  },
}));
vi.mock('./date-range-filter', () => ({
  DateRangeFilter: ({ onChange }: IDateRangeFilterProps) => (
    <button onClick={() => onChange({ from: '2026-11-20', to: '2026-12-10' })}>
      Aplicar datas
    </button>
  ),
}));
vi.mock('./export-csv-button', () => ({ ExportCsvButton: () => null }));
vi.mock('./export-csv-form', () => ({ ExportCsvForm: () => null }));
vi.mock('@/forms/upsert-transaction.form', () => ({
  UpsertTransactionForm: () => <p>Formulário de transação</p>,
}));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: '11111111-1111-1111-1111-111111111111' }),
}));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({
    nameById: new Map<string, string>(),
    options: mocks.accountOptions,
    isLoading: mocks.accountsLoading,
    isError: mocks.accountsError,
    isUnanswered: mocks.accountsUnanswered,
  }),
}));
vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({ data: { data: mocks.categories } }),
}));
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetTransactions: () => {
    let total = mocks.rows.length;
    if (mocks.total != null) total = mocks.total;
    return {
      data: {
        data: mocks.rows,
        pagination: { total, totalPages: 1 },
        summary: {
          totalExpense: 999900,
          totalIncome: 0,
          percentUsed: null,
          alert: null,
          cardUnposted: mocks.cardUnposted,
        },
      },
      isLoading: false,
      isFetching: mocks.isFetching,
      isPlaceholderData: mocks.isPlaceholderData,
      isLoadingError: mocks.isLoadingError,
      refetch: mocks.refetch,
    };
  },
}));

const renderWrapper = (searchParams: string) => {
  const Wrapper = ({ children }: ICardBillsTestWrapperProps) => (
    <NuqsTestingAdapter hasMemory searchParams={searchParams}>
      <QueryClientProvider client={new QueryClient()}>
        <SidebarProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </SidebarProvider>
      </QueryClientProvider>
    </NuqsTestingAdapter>
  );
  return Wrapper;
};
const wrapper = renderWrapper('');

const LINE = 'Previsto e informado no cartão, ainda sem lançamento';

afterEach(() => {
  cleanup();
  mocks.header.mockClear();
  mocks.periodRow.mockClear();
  mocks.cardUnposted = 0;
  mocks.isFetching = false;
  mocks.isPlaceholderData = false;
  mocks.isLoadingError = false;
  mocks.refetch.mockClear();
  mocks.rows = [];
  mocks.total = undefined;
  mocks.accountOptions = [];
  mocks.accountsLoading = false;
  mocks.accountsError = false;
  mocks.accountsUnanswered = false;
  mocks.categories = [];
});

describe('TransactionsPage card amount without entries', () => {
  it('shows the line with the formatted value, even with no posted rows', () => {
    mocks.cardUnposted = 233637;
    render(<TransactionsPage />, { wrapper });

    expect(screen.getByText('Nenhuma transação neste período')).toBeInTheDocument();
    expect(screen.getByText(LINE).parentElement).toHaveTextContent('R$ 2.336,37');
  });

  it('shows the line along with the posted rows', () => {
    mocks.cardUnposted = 20000;
    mocks.rows = [transactionItem({ displayTitle: 'Mercado' })];
    render(<TransactionsPage />, { wrapper });

    expect(screen.getAllByText('Mercado').length).toBeGreaterThan(0);
    expect(screen.getByText(LINE).parentElement).toHaveTextContent('R$ 200,00');
  });

  it('shows the description of a row in the phone card, where the popover is not reachable', () => {
    mocks.rows = [transactionItem({ description: 'Compra do mês' })];
    render(<TransactionsPage />, { wrapper });

    expect(screen.getByText('Compra do mês')).toBeInTheDocument();
  });

  it('hides the line when everything is already posted', () => {
    render(<TransactionsPage />, { wrapper });

    expect(screen.queryByText(LINE)).not.toBeInTheDocument();
  });

  it('hides the line while the values of another filter are loading', () => {
    mocks.cardUnposted = 233637;
    mocks.isPlaceholderData = true;
    render(<TransactionsPage />, { wrapper });

    expect(screen.queryByText(LINE)).not.toBeInTheDocument();
  });
});

describe('TransactionsPage while the same filters are read again', () => {
  it('keeps the rows on the screen, so an edited row does not blink', () => {
    mocks.rows = [transactionItem({ displayTitle: 'Mercado' })];
    mocks.isFetching = true;
    render(<TransactionsPage />, { wrapper });

    expect(screen.getAllByText('Mercado').length).toBeGreaterThan(0);
    expect(screen.queryByText('Carregando...')).not.toBeInTheDocument();
  });
});

describe('TransactionsPage when the request fails', () => {
  it('says it could not load instead of showing an empty table or zero totals', () => {
    mocks.isLoadingError = true;
    render(<TransactionsPage />, { wrapper });

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as transações.');
    expect(screen.queryByText('Nenhuma transação neste período')).not.toBeInTheDocument();
    expect(screen.queryByText('R$ 0,00')).not.toBeInTheDocument();
    expect(screen.getAllByText('indisponível')).toHaveLength(3);
  });

  it('asks again when the user retries', () => {
    mocks.isLoadingError = true;
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the empty state when the request worked and there is nothing to show', () => {
    render(<TransactionsPage />, { wrapper });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Nenhuma transação neste período')).toBeInTheDocument();
  });
});

const FILTERS_TITLE = 'Nenhuma transação com esses filtros';
const PERIOD_TITLE = 'Nenhuma transação neste período';
const ALL_TITLE = 'Você ainda não tem transações';

const button = (name: string) => screen.getByRole('button', { name });
const radio = (name: string) => screen.getByRole('radio', { name });
const list = () => screen.getByRole('region', { name: 'Lista de transações' });

describe('TransactionsPage empty state', () => {
  it('offers to clear the filters when a filter hides everything', () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(radio('Saídas'));

    expect(screen.getByText(FILTERS_TITLE)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nova transação' })).not.toBeInTheDocument();

    fireEvent.click(button('Limpar filtros'));

    expect(radio('Todos')).toBeChecked();
    expect(screen.getByText(PERIOD_TITLE)).toBeInTheDocument();
  });

  it('keeps the filter message when all periods is also on', () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(button('Todos os períodos'));
    fireEvent.click(radio('Saídas'));

    expect(screen.getByText(FILTERS_TITLE)).toBeInTheDocument();
  });

  it('offers all periods when the selected period is empty', () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(button('Ver todos os períodos'));

    expect(button('Todos os períodos')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(ALL_TITLE)).toBeInTheDocument();
  });

  it('offers the check-in when there is no transaction at all', () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(button('Todos os períodos'));

    expect(screen.getByRole('link', { name: 'Fazer check-in' })).toHaveAttribute(
      'href',
      '/check-in'
    );
    expect(button('Nova transação')).toBeInTheDocument();
  });

  it('keeps the generic message on an empty page of a list with transactions', () => {
    mocks.total = 20;
    render(<TransactionsPage />, { wrapper });

    expect(screen.getByText('Nenhuma transação encontrada')).toBeInTheDocument();
    expect(screen.queryByText(PERIOD_TITLE)).not.toBeInTheDocument();
  });

  it('keeps the new transaction dialog open while the list of another filter loads', () => {
    const { rerender } = render(<TransactionsPage />, { wrapper });

    fireEvent.click(button('Nova transação'));
    mocks.isPlaceholderData = true;
    rerender(<TransactionsPage />);

    expect(screen.queryByText(PERIOD_TITLE)).not.toBeInTheDocument();
    expect(screen.getByText('Formulário de transação')).toBeInTheDocument();
  });

  it('moves focus to the list when the new transaction dialog closes', async () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(button('Nova transação'));
    fireEvent.click(button('Fechar'));

    await waitFor(() => expect(list()).toHaveFocus());
  });

  it('moves focus to the list after the filters are cleared', () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(radio('Saídas'));
    fireEvent.click(button('Limpar filtros'));

    expect(list()).toHaveFocus();
  });

  it('moves focus to the list after all periods are shown', () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(button('Ver todos os períodos'));

    expect(list()).toHaveFocus();
  });
});

describe('TransactionsPage date range', () => {
  const expectPeriodDisabled = (disabled: boolean) => {
    expect(mocks.header.mock.lastCall?.[0].periodDisabled).toBe(disabled);
    expect(mocks.periodRow.mock.lastCall?.[0].disabled).toBe(disabled);
  };

  it('renames the result and disables the period while a range is active', () => {
    render(<TransactionsPage />, { wrapper });
    expect(screen.getByText('Resultado do período')).toBeInTheDocument();
    expectPeriodDisabled(false);

    fireEvent.click(screen.getByRole('button', { name: 'Aplicar datas' }));

    expect(screen.getByText('Resultado do intervalo')).toBeInTheDocument();
    expectPeriodDisabled(true);
  });

  it('offers to clear the dates when the range is empty', () => {
    render(<TransactionsPage />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar datas' }));

    expect(screen.getByText('Limpe os filtros para ver as outras.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

    expect(screen.getByText('Resultado do período')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma transação neste período')).toBeInTheDocument();
  });

  it('disables the period when all periods is on', () => {
    render(<TransactionsPage />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Todos os períodos' }));

    expectPeriodDisabled(true);
  });
});

const ACCOUNT = '3f2b8c1e-5a4d-4e8a-9b1f-2c6d7e8f9a0b';
const CATEGORY = '7a1c9d2e-3b4f-4a6c-8d5e-1f0a2b3c4d5e';
const REMOVE_CATEGORY = 'Remover filtro da categoria Alimentação';

describe('TransactionsPage filters from the URL', () => {
  it('shows the category as a chip that can be removed', () => {
    mocks.categories = [{ id: CATEGORY, name: 'Alimentação' }];
    render(<TransactionsPage />, { wrapper: renderWrapper(`?category=${CATEGORY}`) });
    expect(screen.getByText('Alimentação')).toBeInTheDocument();
    expect(screen.getByText(FILTERS_TITLE)).toBeInTheDocument();

    fireEvent.click(button(REMOVE_CATEGORY));

    expect(screen.queryByRole('button', { name: REMOVE_CATEGORY })).not.toBeInTheDocument();
    expect(screen.getByText(PERIOD_TITLE)).toBeInTheDocument();
    expect(list()).toHaveFocus();
  });

  it('names the chip generically while the category is unknown', () => {
    render(<TransactionsPage />, { wrapper: renderWrapper(`?category=${CATEGORY}`) });

    expect(screen.getByText('Categoria')).toBeInTheDocument();
    expect(button('Remover filtro da categoria')).toBeInTheDocument();
  });

  it('shows an account that is not in the list as removed', () => {
    render(<TransactionsPage />, { wrapper: renderWrapper(`?account=${ACCOUNT}`) });

    expect(screen.getByRole('combobox', { name: 'Filtrar por conta' })).toHaveTextContent(
      'Conta removida'
    );
  });

  it.each(['accountsLoading', 'accountsError', 'accountsUnanswered'] as const)(
    'says the list is filtered by account while %s',
    (state) => {
      mocks[state] = true;
      render(<TransactionsPage />, { wrapper: renderWrapper(`?account=${ACCOUNT}`) });

      expect(screen.getByRole('combobox', { name: 'Filtrar por conta' })).toHaveTextContent(
        'Conta filtrada'
      );
      expect(screen.queryByText('Conta removida')).not.toBeInTheDocument();
    }
  );

  it('names a category out of the list after the loaded rows', () => {
    mocks.rows = [transactionItem({ category: { id: CATEGORY, name: 'Alimentação' } })];
    render(<TransactionsPage />, { wrapper: renderWrapper(`?category=${CATEGORY}`) });

    expect(button(REMOVE_CATEGORY)).toBeInTheDocument();
  });

  it('shows the name of a listed account', () => {
    mocks.accountOptions = [{ value: ACCOUNT, label: 'Carteira' }];
    render(<TransactionsPage />, { wrapper: renderWrapper(`?account=${ACCOUNT}`) });

    expect(screen.getByRole('combobox', { name: 'Filtrar por conta' })).toHaveTextContent(
      'Carteira'
    );
  });
});
