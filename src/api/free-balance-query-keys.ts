import { getGetAccountsQueryKey } from '@/api/generated/hooks/accounts/accounts';
import {
  getGetOverviewDashboardQueryKey,
  getGetOverviewForecastQueryKey,
} from '@/api/generated/hooks/overview/overview';

// Prefixo: vale para o histórico de qualquer cartão.
export const CARD_BILL_HISTORY_QUERY_KEY = ['/overview/card-bills/history'];

export const freeBalanceQueryKeys = () => [
  getGetOverviewForecastQueryKey(),
  getGetOverviewDashboardQueryKey(),
  getGetAccountsQueryKey(),
];
