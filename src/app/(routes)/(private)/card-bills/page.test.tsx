import { SidebarProvider } from '@/components/ui/sidebar';
import type { CardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CardBillsPage from './page';

const mocks = vi.hoisted(() => ({
  accounts: [] as { id: string; name: string; type: string; isActive: boolean }[],
  bills: [] as { accountId: string; total: number }[],
  historyParams: vi.fn(),
  history: { bills: [], installmentItems: [] } as { bills: unknown[]; installmentItems: unknown[] },
}));

vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock('@/components/evilcharts/charts/bar-chart', () => ({
  EvilBarChart: () => <div data-testid="chart" />,
}));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ accounts: mocks.accounts, isLoading: false, isError: false }),
}));
vi.mock('@/api/generated/hooks/overview/overview', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetOverviewCardBills: () => ({ data: { data: { bills: mocks.bills } } }),
  useGetOverviewCardBillsHistory: (params: { accountId: string }) => {
    mocks.historyParams(params);
    return { data: { data: mocks.history }, isLoading: false, isError: false, refetch: vi.fn() };
  },
}));

const wrapper = ({ children }: CardBillsTestWrapperProps) => (
  <SidebarProvider>{children}</SidebarProvider>
);

const card = (id: string, name: string) => ({ id, name, type: 'credit_card', isActive: true });

afterEach(() => {
  cleanup();
  mocks.historyParams.mockClear();
});

describe('CardBillsPage', () => {
  it('opens on the card with the largest open bill', () => {
    mocks.accounts = [card('nubank', 'Crédito Nubank'), card('inter', 'Crédito Inter')];
    mocks.bills = [
      { accountId: 'nubank', total: 19946 },
      { accountId: 'inter', total: 233637 },
    ];
    render(<CardBillsPage />, { wrapper });

    expect(screen.getByRole('heading', { name: 'Faturas' })).toBeInTheDocument();
    expect(mocks.historyParams).toHaveBeenLastCalledWith({ accountId: 'inter' });
    expect(screen.getByRole('combobox', { name: 'Cartão' })).toHaveTextContent('Crédito Inter');
  });

  it('tells how to get projected installments when the card has none', () => {
    mocks.accounts = [card('pj', 'Cartão Nubank PJ')];
    mocks.bills = [];
    render(<CardBillsPage />, { wrapper });

    expect(
      screen.getByText(
        'Parcelas previstas aparecem depois de importar uma fatura em PDF deste cartão.'
      )
    ).toBeInTheDocument();
  });

  it('sends to the accounts page when there is no card', () => {
    mocks.accounts = [{ id: 'conta', name: 'Inter', type: 'checking', isActive: true }];
    mocks.bills = [];
    render(<CardBillsPage />, { wrapper });

    expect(screen.getByText(/Nenhum cartão cadastrado/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cadastre um cartão' })).toHaveAttribute(
      'href',
      '/accounts'
    );
  });
});
