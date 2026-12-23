'use client';

import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  useDeleteAccountsIdBillPaymentDueDate,
  usePostAccountsIdBillPayment,
} from '@/api/generated/hooks/accounts/accounts';
import {
  getGetOverviewCardBillsHistoryQueryKey,
  getGetOverviewCardBillsQueryKey,
} from '@/api/generated/hooks/overview/overview';
import { getErrorMessage } from '@/lib/errors';
import type { CustomAxiosError } from '@/types/error.type';
import { useQueryClient } from '@tanstack/react-query';
import { toastError } from '@/lib/toast';

export const useBillPaymentAction = () => {
  const queryClient = useQueryClient();
  const mutation = {
    onSuccess: () =>
      [
        getGetOverviewCardBillsQueryKey(),
        // Sem parâmetros é prefixo: vale para o histórico de qualquer cartão.
        getGetOverviewCardBillsHistoryQueryKey(),
        ...freeBalanceQueryKeys(),
      ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey })),
    onError: (error: unknown) => toastError(getErrorMessage(error as CustomAxiosError)),
  };
  const markMutation = usePostAccountsIdBillPayment({ mutation });
  const unmarkMutation = useDeleteAccountsIdBillPaymentDueDate({ mutation });

  return {
    markPaid: (accountId: string, dueDate: string) =>
      markMutation.mutate({ id: accountId, data: { dueDate } }),
    unmarkPaid: (accountId: string, dueDate: string) =>
      unmarkMutation.mutate({ id: accountId, dueDate }),
    isPending: markMutation.isPending || unmarkMutation.isPending,
  };
};
