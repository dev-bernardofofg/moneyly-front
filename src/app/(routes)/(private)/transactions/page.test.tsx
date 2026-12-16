import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { CardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TransactionsPage from './page';

const mocks = vi.hoisted(() => ({
  cardUnposted: 0,
  isFetching: false,
  rows: [] as { id: string; title: string; date: string }[],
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
