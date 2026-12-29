import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
} from '@/api/generated/hooks/overview/overview';
import {
  getGetRecurringTransactionsQueryKey,
  getGetRecurringTransactionsSuggestionsQueryKey,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';

// O que muda quando muda o que ainda vai cair.
export const recurringDataQueryKeys = () => [
  getGetRecurringTransactionsQueryKey(),
  // O back tira das sugestões o que já tem recorrência, ativa ou pausada.
  getGetRecurringTransactionsSuggestionsQueryKey(),
  getGetOverviewInsightsQueryKey(),
  getGetOverviewInsightsPlacesQueryKey(),
  ...freeBalanceQueryKeys(),
];
