'use client';

import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getDeleteAccountsIdBillPaymentDueDateMutationKey,
  getPostAccountsIdBillPaymentMutationKey,
  useDeleteAccountsIdBillPaymentDueDate,
  usePostAccountsIdBillPayment,
} from '@/api/generated/hooks/accounts/accounts';
import type {
  DeleteAccountsIdBillPaymentDueDateMutationVariables,
  PostAccountsIdBillPaymentMutationVariables,
} from '@/api/generated/hooks/accounts/accounts';
import {
  getGetOverviewCardBillsHistoryQueryKey,
  getGetOverviewCardBillsQueryKey,
} from '@/api/generated/hooks/overview/overview';
import { UNDO_TOAST_DURATION_MS } from '@/constants/toast.constant';
import { getErrorMessage } from '@/lib/errors';
import type { CustomAxiosError } from '@/types/error.type';
import type { IBillPaymentActionInput } from '@/types/components-cards.type';
import { useMutationState, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import { BILL_PAID_TOAST } from './bill-payment.constant';
import { describePaidBill } from './bill-payment.helpers';

// Pela fatura, não pela instância: quem sai da tela e volta encontra o pagamento ainda em andamento.
export const useIsBillPaymentPending = (accountId: string, dueDay: string | null): boolean => {
  const marking = useMutationState({
    filters: { mutationKey: getPostAccountsIdBillPaymentMutationKey(), status: 'pending' },
    select: ({ state }) => state.variables as PostAccountsIdBillPaymentMutationVariables,
  });
  const unmarking = useMutationState({
    filters: { mutationKey: getDeleteAccountsIdBillPaymentDueDateMutationKey(), status: 'pending' },
    select: ({ state }) => state.variables as DeleteAccountsIdBillPaymentDueDateMutationVariables,
  });

  return (
    marking.some(({ id, data }) => id === accountId && data?.dueDate === dueDay) ||
    unmarking.some(({ id, dueDate }) => id === accountId && dueDate === dueDay)
  );
};

export const useBillPaymentAction = ({ undo, onMarked }: IBillPaymentActionInput = {}) => {
  const queryClient = useQueryClient();
  const mutation = {
    // A promise segura a mutação pendente: senão o botão reativa antes de a tela atualizar.
    onSuccess: () =>
      Promise.all(
        [
          getGetOverviewCardBillsQueryKey(),
          // Sem parâmetros é prefixo: vale para o histórico de qualquer cartão.
          getGetOverviewCardBillsHistoryQueryKey(),
          ...freeBalanceQueryKeys(),
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      ),
    onError: (error: unknown) => toastError(getErrorMessage(error as CustomAxiosError)),
  };
  const unmarkMutation = useDeleteAccountsIdBillPaymentDueDate({ mutation });
  // No hook, não no mutate(): a linha pode sair da tela antes da resposta e o callback se perderia.
  const markMutation = usePostAccountsIdBillPayment({
    mutation: {
      onError: mutation.onError,
      onSuccess: (_response, variables) => {
        const refreshed = mutation.onSuccess();
        if (onMarked) onMarked();
        if (!undo || !variables.data) return refreshed;
        const { id, data } = variables;
        toast.success(BILL_PAID_TOAST.message, {
          description: describePaidBill(undo.billName, data.dueDate),
          duration: UNDO_TOAST_DURATION_MS,
          action: {
            label: BILL_PAID_TOAST.undo,
            onClick: () => unmarkMutation.mutate({ id, dueDate: data.dueDate }),
          },
        });
        undo.onOffered();
        return refreshed;
      },
    },
  });

  return {
    markPaid: (accountId: string, dueDate: string) =>
      markMutation.mutate({ id: accountId, data: { dueDate } }),
    unmarkPaid: (accountId: string, dueDate: string) =>
      unmarkMutation.mutate({ id: accountId, dueDate }),
    isPending: markMutation.isPending || unmarkMutation.isPending,
    // O sucesso anterior fica na mutação: só vale o da última ação.
    isMarked: markMutation.isSuccess && markMutation.submittedAt > unmarkMutation.submittedAt,
    isUnmarked: unmarkMutation.isSuccess && unmarkMutation.submittedAt > markMutation.submittedAt,
  };
};
