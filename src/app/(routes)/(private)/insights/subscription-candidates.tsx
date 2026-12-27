'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { useIdempotencyKey } from '@/hooks/use-idempotency-key';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import {
  getGetRecurringTransactionsQueryKey,
  usePostRecurringTransactionsFromSubscription,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import {
  getGetTransactionsSubscriptionsQueryKey,
  useGetTransactionsSubscriptions,
} from '@/api/generated/hooks/transactions/transactions';
import type { SubscriptionCandidate } from '@/api/generated/types/SubscriptionCandidate';
import { CustomAxiosError } from '@/types/error.type';
import type { ISubscriptionRowProps } from '@/types/routes-insights.type';
import { useQueryClient } from '@tanstack/react-query';
import { Repeat } from 'lucide-react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';

const CADENCE_LABEL: Record<SubscriptionCandidate['cadence'], string> = {
  weekly: 'Semanal',
  monthly: 'Mensal',
  yearly: 'Anual',
};

export const SubscriptionRow = ({ candidate }: ISubscriptionRowProps) => {
  const queryClient = useQueryClient();

  const idempotency = useIdempotencyKey();
  const { mutate: convert, isPending } = usePostRecurringTransactionsFromSubscription({
    mutation: {
      onSuccess: (res) => {
        idempotency.renew();
        toast.success(
          `Recorrente criada. Próxima cobrança em ${FN_UTILS_DATE.formatInBusinessTZ(
            res.data.nextExecution,
            'dd/MM'
          )}.`
        );
        // O back tira da lista o título de recorrente ativa.
        [
          getGetRecurringTransactionsQueryKey(),
          getGetTransactionsSubscriptionsQueryKey(),
          ...freeBalanceQueryKeys(),
        ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      },
      // 409 (recorrente ativa com mesmo título) e 400 (categoria inexistente) trazem a
      // mensagem em `error` — getErrorMessage já a extrai.
      onError: (error: CustomAxiosError) => {
        toastError(getErrorMessage(error));
      },
    },
  });

  const handleConvert = () => {
    const payload = {
      title: candidate.title,
      amount: candidate.averageAmount,
      categoryId: candidate.categoryId,
      cadence: candidate.cadence,
      nextEstimatedDate: candidate.nextEstimatedDate,
    };
    convert({ data: { ...payload, idempotencyKey: idempotency.keyFor(payload) } });
  };

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium text-foreground">{candidate.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {candidate.categoryName} · {CADENCE_LABEL[candidate.cadence]} · {candidate.occurrences}x ·
          ~{FN_UTILS_NUMBERS.formatCurrency(candidate.monthlyCost)}/mês
        </p>
      </div>
      <div className="flex items-center gap-3 whitespace-nowrap">
        <span className="text-sm font-semibold text-expense-strong">
          {FN_UTILS_NUMBERS.formatCurrency(candidate.averageAmount)}
        </span>
        <BaseButton
          variant="outline"
          onClick={handleConvert}
          isLoading={isPending}
          loadingText="Convertendo..."
        >
          <Repeat className="mr-1 size-4" />
          Converter em recorrente
        </BaseButton>
      </div>
    </li>
  );
};

/** Candidatos a assinatura ainda não cadastrados como recorrência. */
export const useSubscriptionCandidates = () => {
  const { data, isLoading } = useGetTransactionsSubscriptions();
  let candidates: SubscriptionCandidate[] = [];
  if (data?.data != null) candidates = data.data;
  return { candidates, isLoading };
};
