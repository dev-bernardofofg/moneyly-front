import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
} from '@/api/generated/hooks/overview/overview';
import { getGetRecurringTransactionsQueryKey } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { getGetTransactionsSubscriptionsQueryKey } from '@/api/generated/hooks/transactions/transactions';

// O que muda quando muda o que ainda vai cair.
export const recurringDataQueryKeys = () => [
  getGetRecurringTransactionsQueryKey(),
  // O back tira das sugestões o título de recorrente ativa.
  getGetTransactionsSubscriptionsQueryKey(),
  getGetOverviewInsightsQueryKey(),
  getGetOverviewInsightsPlacesQueryKey(),
  ...freeBalanceQueryKeys(),
];
