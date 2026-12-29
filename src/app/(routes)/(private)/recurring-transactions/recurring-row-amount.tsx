'use client';

import { usePutRecurringTransactionsId } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import { queryClient } from '@/contexts';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import { CustomAxiosError } from '@/types/error.type';
import type { IRecurringRowProps } from '@/types/routes-recurring-transactions.type';
import { RecurringAmountField } from './recurring-amount-field';
import { isCompletedInstallment } from './recurring-transaction.utils';

// Uma mutação por linha: salvar duas seguidas não mistura o estado de uma com o da outra.
export const RecurringRowAmount = ({ item }: IRecurringRowProps) => {
  const { mutate, isPending, variables } = usePutRecurringTransactionsId({
    mutation: {
      // Pendente até a releitura: o valor antigo não pisca entre a resposta e a lista nova.
      onSuccess: () =>
        Promise.all(
          recurringDataQueryKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey }))
        ),
      onError: (error: CustomAxiosError) => {
        toastError(getErrorMessage(error));
      },
    },
  });

  let amount = item.amount;
  if (isPending && variables.data) amount = Number(variables.data.amount);

  return (
    <RecurringAmountField
      title={item.title}
      amount={amount}
      type={item.type}
      disabled={isCompletedInstallment(item)}
      isSaving={isPending}
      onSave={(cents) => mutate({ id: item.id, data: { amount: cents } })}
    />
  );
};
