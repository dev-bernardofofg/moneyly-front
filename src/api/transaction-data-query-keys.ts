import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getGetOverviewCardBillsHistoryQueryKey,
  getGetOverviewCardBillsQueryKey,
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
  getGetOverviewMoneyFlowQueryKey,
} from '@/api/generated/hooks/overview/overview';
import {
  getGetTransactionsQueryKey,
  getGetTransactionsSummaryQueryKey,
} from '@/api/generated/hooks/transactions/transactions';
import { getGetUserFinancialPeriodsQueryKey } from '@/api/generated/hooks/user/user';

export const transactionDataQueryKeys = () => [
  getGetTransactionsQueryKey(),
  getGetTransactionsSummaryQueryKey(),
  getGetOverviewInsightsQueryKey(),
  getGetOverviewInsightsPlacesQueryKey(),
  getGetUserFinancialPeriodsQueryKey(),
  getGetOverviewCardBillsQueryKey(),
  getGetOverviewCardBillsHistoryQueryKey(),
  getGetOverviewMoneyFlowQueryKey(),
  ...freeBalanceQueryKeys(),
];
