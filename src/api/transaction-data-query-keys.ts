import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getGetOverviewCardBillsHistoryQueryKey,
  getGetOverviewCardBillsQueryKey,
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
  getGetOverviewMoneyFlowQueryKey,
} from '@/api/generated/hooks/overview/overview';
import {
  getGetRecurringTransactionsQueryKey,
  getGetRecurringTransactionsSuggestionsQueryKey,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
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
  // Excluir ou trocar o tipo de um pagamento ligado devolve a previsão e muda o que se repete.
  getGetRecurringTransactionsQueryKey(),
  getGetRecurringTransactionsSuggestionsQueryKey(),
  ...freeBalanceQueryKeys(),
];
