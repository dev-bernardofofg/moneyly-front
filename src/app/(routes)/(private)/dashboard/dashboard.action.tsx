import { useAccounts } from '@/hooks/use-accounts';
import { usePeriod } from '@/contexts/period-provider';
import {
  useGetOverviewCardBills,
  useGetOverviewDashboard,
  useGetOverviewForecast,
} from '@/api/generated/hooks/overview/overview';
import type { RecentTransactionItem } from '@/api/generated';
import type { DashboardChartSeries, StatConfig } from '@/types/routes-dashboard.type';
import { TrendingDown, TrendingUp } from 'lucide-react';

export const DASHBOARD_STATS_CONFIG: StatConfig[] = [
  {
    name: 'Entradas',
    indicator: 'totalIncome',
    icon: TrendingUp,
    description: 'Entradas totais',
    isMonetary: true,
    variant: 'default',
  },
  {
    name: 'Saídas',
    indicator: 'totalExpense',
    icon: TrendingDown,
    description: 'Gastos totais',
    isMonetary: true,
    variant: 'destructive',
  },
];

export const useDashboardAction = () => {
  const { selectedPeriodId } = usePeriod();
  const { data: overviewData, isPending: isPostingOverview } = useGetOverviewDashboard({
    periodId: selectedPeriodId || undefined,
  });

  const {
    data: forecastData,
    isLoading: forecastLoading,
    isError: forecastError,
    refetch: retryForecast,
  } = useGetOverviewForecast();

  const {
    data: cardBillsData,
    isLoading: cardBillsLoading,
    isError: cardBillsError,
    refetch: retryCardBills,
  } = useGetOverviewCardBills({ periodId: selectedPeriodId || undefined });

  const { accounts, isLoading: accountsLoading, isError: accountsError } = useAccounts();
  const forecast = forecastData?.data;
  const previews = overviewData?.data?.previews;
  const subs = previews?.subscriptions;
  const cmp = previews?.comparison;
  let recentTransactions: RecentTransactionItem[] = [];
  if (overviewData?.data?.recentTransactions != null) {
    recentTransactions = overviewData.data.recentTransactions;
  }
  let chartSeries: DashboardChartSeries = [];
  if (overviewData?.data?.chart?.data != null) chartSeries = overviewData.data.chart.data;
  const stats = overviewData?.data?.stats;

  return {
    data: {
      forecast,
      accounts,
      subs,
      cmp,
      recentTransactions,
      chartSeries,
      stats,
      cardBills: cardBillsData?.data,
    },
    loading: {
      isPostingOverview,
      forecastLoading,
      forecastError,
      accountsLoading,
      accountsError,
      cardBillsLoading,
      cardBillsError,
    },
    retry: {
      forecast: () => retryForecast(),
      cardBills: () => retryCardBills(),
    },
  };
};
