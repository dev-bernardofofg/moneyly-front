import type { DashboardStats } from '@/api/generated/types/DashboardStats';
import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { IHeaderTitleMockProps } from '@/types/components-layout.type';
import type {
  ICardBillsTestWrapperProps,
  DashboardChartSeries,
} from '@/types/routes-dashboard.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from './page';

const mocks = vi.hoisted(() => ({
  overviewError: false,
  retryOverview: vi.fn(),
  chartSeries: [] as DashboardChartSeries,
  stats: undefined as DashboardStats | undefined,
}));

vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: IHeaderTitleMockProps) => <h1>{title}</h1>,
}));
vi.mock('@/components/layout/period-row', () => ({ PeriodRow: () => null }));
vi.mock('@/components/cards/free-balance-section', () => ({ FreeBalanceSection: () => null }));
vi.mock('@/components/portals/base-dialog', () => ({ BaseDialog: () => null }));
vi.mock('@/forms/transaction.tabs', () => ({ TransactionTabs: () => null }));
vi.mock('./accounts-overview-section', () => ({ AccountsOverviewSection: () => null }));
vi.mock('./period-calendar-section', () => ({ PeriodCalendarSection: () => null }));
vi.mock('./flow-cards', () => ({ FlowCards: () => null }));
vi.mock('./setup-checklist', () => ({ SetupChecklist: () => null }));
vi.mock('./subscriptions-notice', () => ({ SubscriptionsNotice: () => null }));
vi.mock('./dashboard.action', () => ({
  useDashboardAction: () => ({
    data: {
      forecast: undefined,
      accounts: [],
      subs: undefined,
      samePoint: null,
      recentTransactions: [],
      chartSeries: mocks.chartSeries,
      stats: mocks.stats,
      cardBills: undefined,
    },
    loading: {
      isPostingOverview: false,
      overviewError: mocks.overviewError,
      forecastLoading: false,
      forecastError: false,
      accountsLoading: false,
      accountsError: false,
      cardBillsLoading: false,
      cardBillsError: false,
    },
    retry: { overview: mocks.retryOverview, forecast: vi.fn(), cardBills: vi.fn() },
  }),
}));

const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
  <SidebarProvider>
    <TooltipProvider>{children}</TooltipProvider>
  </SidebarProvider>
);

const renderPage = () => render(<DashboardPage />, { wrapper });

afterEach(() => {
  cleanup();
  mocks.overviewError = false;
  mocks.chartSeries = [];
  mocks.stats = undefined;
  mocks.retryOverview.mockClear();
});

describe('DashboardPage when the overview fails', () => {
  it('keeps the empty states when the overview worked and has nothing', () => {
    render(<DashboardPage />, { wrapper });

    expect(screen.getByRole('heading', { name: 'Para onde foi' })).toBeInTheDocument();
    expect(screen.getByText('Nenhuma transação neste período.')).toBeInTheDocument();
    expect(screen.getByText('Nenhum gasto neste período.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error in the recent transactions and in the blocks, not the empty states', () => {
    mocks.overviewError = true;
    render(<DashboardPage />, { wrapper });

    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect(screen.queryByText('Nenhuma transação neste período.')).not.toBeInTheDocument();
    expect(screen.queryByText('Nenhum gasto neste período.')).not.toBeInTheDocument();
  });

  it('asks the overview again when the user retries', () => {
    mocks.overviewError = true;
    render(<DashboardPage />, { wrapper });

    fireEvent.click(screen.getAllByRole('button', { name: 'Tentar de novo' })[0]);

    expect(mocks.retryOverview).toHaveBeenCalledTimes(1);
  });
});

describe('DashboardPage composition', () => {
  it('gives the period total to the category blocks', () => {
    mocks.chartSeries = [{ name: 'Alimentação', expense: 50000, income: 0 }];
    mocks.stats = {
      totalIncome: 0,
      totalExpense: 30000,
      balance: 0,
      percentUsed: null,
      remainingBudget: 0,
    };
    renderPage();

    expect(screen.getByText(/R\$\s200,00 em estornos/)).toBeInTheDocument();
  });

  it('keeps the phone order of the blocks', () => {
    const { container } = renderPage();

    const order = [...container.querySelectorAll('[data-block]')].map((el) =>
      el.getAttribute('data-block')
    );
    expect(order).toEqual([
      'free-balance',
      'calendar',
      'flows',
      'categories',
      'accounts',
      'recent',
    ]);
  });
});
