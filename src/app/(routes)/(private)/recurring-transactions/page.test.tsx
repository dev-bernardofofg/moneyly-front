import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { IHeaderTitleMockProps } from '@/types/components-layout.type';
import type { ICardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RecurringTransactionsPage from './page';

const mocks = vi.hoisted(() => ({
  hasError: false,
  activeError: false,
  retry: vi.fn(),
}));

vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: IHeaderTitleMockProps) => <h1>{title}</h1>,
}));
vi.mock('@/components/portals/base-dialog', () => ({ BaseDialog: () => null }));
vi.mock('@/forms/upsert-transaction-recurring.form', () => ({
  UpsertTransactionRecurringForm: () => null,
}));
vi.mock('./recurring-transaction.table', () => ({
  RecurringTransactionTable: () => <p>tabela de recorrentes</p>,
}));
vi.mock('./recurring-transaction.action', () => ({
  useRecurringTransactionsAction: () => ({
    data: undefined,
    activeData: undefined,
    activeLoading: false,
    isLoading: false,
    hasError: mocks.hasError,
    activeError: mocks.activeError,
    retry: mocks.retry,
    paginationParams: { page: 1, limit: 10 },
    setPaginationParams: vi.fn(),
  }),
}));

const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
  <SidebarProvider>
    <TooltipProvider>{children}</TooltipProvider>
  </SidebarProvider>
);

afterEach(() => {
  cleanup();
  mocks.hasError = false;
  mocks.activeError = false;
  mocks.retry.mockClear();
});

describe('RecurringTransactionsPage', () => {
  it('shows the table and the totals when the requests worked', () => {
    render(<RecurringTransactionsPage />, { wrapper });

    expect(screen.getByText('tabela de recorrentes')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error instead of the table when the list fails', () => {
    mocks.hasError = true;
    render(<RecurringTransactionsPage />, { wrapper });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as recorrentes.'
    );
    expect(screen.queryByText('tabela de recorrentes')).not.toBeInTheDocument();
  });

  it('shows dashes instead of zero totals when only the active list fails', () => {
    mocks.activeError = true;
    render(<RecurringTransactionsPage />, { wrapper });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('R$ 0,00')).not.toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
  });

  it('asks again when the user retries', () => {
    mocks.hasError = true;
    render(<RecurringTransactionsPage />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(mocks.retry).toHaveBeenCalledTimes(1);
  });
});
