'use client';

import { useDeleteAccountsId } from '@/api/generated/hooks/accounts/accounts';
import {
  getGetOverviewCardBillsQueryKey,
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
  getGetOverviewMoneyFlowQueryKey,
  useGetOverviewCardBills,
} from '@/api/generated/hooks/overview/overview';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { useAccounts } from '@/hooks/use-accounts';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ACCOUNT_REMOVED_MESSAGE } from './accounts.constant';
import { accountTotals } from './accounts.helpers';

export const useAccountsAction = () => {
  const queryClient = useQueryClient();
  const { accounts, isLoading, isError, isUnanswered, retry } = useAccounts();
  const openBills = useGetOverviewCardBills();
  const bills = openBills.data?.data;
  // Offline o request fica pausado: sem loading nem erro, e sem resposta.
  const isBillsUnanswered = openBills.fetchStatus === 'paused' && openBills.isPending;

  const active = accounts.filter((account) => account.isActive);
  const holdings = active.filter((account) => account.type !== 'credit_card');
  const cards = active.filter((account) => account.type === 'credit_card');
  const hasError = isError || isUnanswered;
  // Com as contas fora do ar, são as faturas que dizem que há o que pagar. Só carregando, espera.
  const hasBills = hasError && Boolean(bills?.bills.length);

  const remove = useDeleteAccountsId({
    mutation: {
      onSuccess: () => {
        toast.success(ACCOUNT_REMOVED_MESSAGE);
        [
          getGetOverviewMoneyFlowQueryKey(),
          getGetOverviewCardBillsQueryKey(),
          // A conta que sai muda o que vale para comparar.
          getGetOverviewInsightsQueryKey(),
          getGetOverviewInsightsPlacesQueryKey(),
          ...freeBalanceQueryKeys(),
        ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      },
      onError: (error: unknown) => toastError(getErrorMessage(error as CustomAxiosError)),
    },
  });

  return {
    holdings,
    cards,
    showOwed: cards.length > 0 || hasBills,
    totals: accountTotals(holdings),
    isLoading,
    hasError,
    // Só convida a cadastrar quem de fato respondeu que não tem nenhuma.
    isEmpty: !isLoading && !hasError && active.length === 0,
    retry,
    bills: bills?.bills,
    owedTotal: bills?.total,
    billsLoading: openBills.isLoading,
    billsError: openBills.isError || isBillsUnanswered,
    retryBills: () => openBills.refetch(),
    isRemoving: remove.isPending,
    remove: (id: string) => remove.mutate({ id }),
  };
};
