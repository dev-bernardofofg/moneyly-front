import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { getGetOverviewMoneyFlowQueryKey } from '@/api/generated/hooks/overview/overview';
import { getGetTransfersQueryKey } from '@/api/generated/hooks/transfers/transfers';

export const transferQueryKeys = () => [
  getGetTransfersQueryKey(),
  // Sem parâmetros é prefixo: vale para o fluxo de qualquer período.
  getGetOverviewMoneyFlowQueryKey(),
  ...freeBalanceQueryKeys(),
];
