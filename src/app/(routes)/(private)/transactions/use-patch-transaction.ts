import { usePutTransactionsId } from '@/api/generated/hooks/transactions/transactions';
import { transactionDataQueryKeys } from '@/api/transaction-data-query-keys';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import type { IPatchTransactionInput } from '@/types/routes-transactions.type';
import { useQueryClient } from '@tanstack/react-query';

export const usePatchTransaction = (
  id: string,
  onSaved?: (data: IPatchTransactionInput) => void
) => {
  const queryClient = useQueryClient();
  const { mutate, isPending, variables } = usePutTransactionsId({
    mutation: {
      // Só termina com a lista relida: antes disso a linha voltaria ao valor antigo por um instante.
      onSuccess: async (_, { data }) => {
        await Promise.all(
          transactionDataQueryKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey }))
        );
        // Aqui e não no mutate: a linha que sai da lista desmonta, e o callback do mutate não roda.
        if (onSaved && data) onSaved(data);
      },
      onError: (error: CustomAxiosError) => toastError(getErrorMessage(error)),
    },
  });

  let saving: IPatchTransactionInput | undefined;
  if (isPending) saving = variables?.data;

  return {
    // O que está sendo gravado agora; undefined quando não há nada em andamento.
    saving,
    patch: (data: IPatchTransactionInput) => mutate({ id, data }),
  };
};
