import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { CardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TransactionsPage from './page';

const mocks = vi.hoisted(() => ({
  cardUnposted: 0,
  isFetching: false,
  isLoadingError: false,
  refetch: vi.fn(),
  rows: [] as { id: string; title: string; date: string; description?: string }[],
}));

vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock('@/components/layout/period-row', () => ({ PeriodRow: () => null }));
vi.mock('./account-filter', () => ({ AccountFilter: () => null }));
vi.mock('./export-csv-button', () => ({ ExportCsvButton: () => null }));
vi.mock('./export-csv-form', () => ({ ExportCsvForm: () => null }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: '11111111-1111-1111-1111-111111111111' }),
}));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ nameById: new Map<string, string>() }),
}));
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetTransactions: () => ({
    data: {
      data: mocks.rows,
      pagination: { total: mocks.rows.length, totalPages: 1 },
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
    isLoadingError: mocks.isLoadingError,
    refetch: mocks.refetch,
  }),
}));

const wrapper = ({ children }: CardBillsTestWrapperProps) => (
  <NuqsTestingAdapter>
    <QueryClientProvider client={new QueryClient()}>
      <SidebarProvider>
        <TooltipProvider>{children}</TooltipProvider>
      </SidebarProvider>
    </QueryClientProvider>
  </NuqsTestingAdapter>
);

const LINE = 'Previsto e informado no cartão, ainda sem lançamento';

afterEach(() => {
  cleanup();
  mocks.cardUnposted = 0;
  mocks.isFetching = false;
  mocks.isLoadingError = false;
  mocks.refetch.mockClear();
  mocks.rows = [];
});

describe('TransactionsPage card amount without entries', () => {
  it('shows the line with the formatted value, even with no posted rows', () => {
    mocks.cardUnposted = 233637;
    render(<TransactionsPage />, { wrapper });

    expect(screen.getByText('Nenhuma transação encontrada')).toBeInTheDocument();
    expect(screen.getByText(LINE).parentElement).toHaveTextContent('R$ 2.336,37');
  });

  it('shows the line along with the posted rows', () => {
    mocks.cardUnposted = 20000;
    mocks.rows = [{ id: '1', title: 'Mercado', date: '2026-12-10T03:00:00.000Z' }];
    render(<TransactionsPage />, { wrapper });

    expect(screen.getAllByText('Mercado').length).toBeGreaterThan(0);
    expect(screen.getByText(LINE).parentElement).toHaveTextContent('R$ 200,00');
  });

  it('shows the description of a row in the phone card, where the popover is not reachable', () => {
    mocks.rows = [
      { id: '1', title: 'Mercado', date: '2026-12-10T03:00:00.000Z', description: 'Compra do mês' },
    ];
    render(<TransactionsPage />, { wrapper });

    expect(screen.getByText('Compra do mês')).toBeInTheDocument();
  });

  it('hides the line when everything is already posted', () => {
    render(<TransactionsPage />, { wrapper });

    expect(screen.queryByText(LINE)).not.toBeInTheDocument();
  });

  it('hides the line while the values of another filter are loading', () => {
    mocks.cardUnposted = 233637;
    mocks.isFetching = true;
    render(<TransactionsPage />, { wrapper });

    expect(screen.queryByText(LINE)).not.toBeInTheDocument();
  });
});

describe('TransactionsPage when the request fails', () => {
  it('says it could not load instead of showing an empty table or zero totals', () => {
    mocks.isLoadingError = true;
    render(<TransactionsPage />, { wrapper });

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as transações.');
    expect(screen.queryByText('Nenhuma transação encontrada')).not.toBeInTheDocument();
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
    expect(screen.getByText('Nenhuma transação encontrada')).toBeInTheDocument();
  });
});
