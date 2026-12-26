import { useAccounts } from '@/hooks/use-accounts';
import { usePeriod } from '@/contexts/period-provider';
import { isPastPeriod } from '@/hooks/use-periods.helpers';
import {
  useGetOverviewCardBills,
  useGetOverviewDashboard,
  useGetOverviewForecast,
  useGetOverviewInsights,
} from '@/api/generated/hooks/overview/overview';
import type { RecentTransactionItem } from '@/api/generated';
import type { DashboardChartSeries, SamePoint } from '@/types/routes-dashboard.type';

export const useDashboardAction = () => {
  const { selectedPeriodId, periods } = usePeriod();
  const {
    data: overviewData,
    isPending: isPostingOverview,
    isLoadingError: overviewError,
    refetch: retryOverview,
  } = useGetOverviewDashboard({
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

  const { data: insightsData } = useGetOverviewInsights({
    periodId: selectedPeriodId || undefined,
  });

  const { accounts, isLoading: accountsLoading, isError: accountsError } = useAccounts();
  const forecast = forecastData?.data;
  const previews = overviewData?.data?.previews;
  const subs = previews?.subscriptions;
  let samePoint: SamePoint | null = null;
  if (insightsData?.data?.spending?.samePoint) samePoint = insightsData.data.spending.samePoint;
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
      samePoint,
      recentTransactions,
      chartSeries,
      stats,
      cardBills: cardBillsData?.data,
      isPastPeriod: isPastPeriod(periods, selectedPeriodId),
    },
    loading: {
      isPostingOverview,
      overviewError,
      forecastLoading,
      forecastError,
      accountsLoading,
      accountsError,
      cardBillsLoading,
      cardBillsError,
    },
    retry: {
      overview: () => retryOverview(),
      forecast: () => retryForecast(),
      cardBills: () => retryCardBills(),
    },
  };
};
