'use client';

import {
  useDeleteAccountsIdBillPaymentDueDate,
  usePostAccountsIdBillPayment,
} from '@/api/generated/hooks/accounts/accounts';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { getGetOverviewCardBillsQueryKey } from '@/api/generated/hooks/overview/overview';
import { BaseButton } from '@/components/clickable/base-button';
import { Badge } from '@/components/ui/badge';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import type { CustomAxiosError } from '@/types/error.type';
import type { BillPaymentStatusProps } from '@/types/routes-dashboard.type';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const BillPaymentStatus = ({ bill }: BillPaymentStatusProps) => {
  const queryClient = useQueryClient();
  const mutation = {
    onSuccess: () =>
      [getGetOverviewCardBillsQueryKey(), ...freeBalanceQueryKeys()].forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      ),
    onError: (error: unknown) => toast.error(getErrorMessage(error as CustomAxiosError)),
  };
  const markPaid = usePostAccountsIdBillPayment({ mutation });
  const unmarkPaid = useDeleteAccountsIdBillPaymentDueDate({ mutation });

  if (!bill.dueDate) return null;
  const dueDay = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, 'yyyy-MM-dd');
  const isPending = markPaid.isPending || unmarkPaid.isPending;

  if (bill.payment) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="border-income text-income-strong">
          {bill.payment.source === 'import' ? 'Paga (extrato)' : 'Paga'}
        </Badge>
        <BaseButton
          variant="ghost"
          size="sm"
          isLoading={isPending}
          onClick={() => unmarkPaid.mutate({ id: bill.accountId, dueDate: dueDay })}
        >
          Desfazer
        </BaseButton>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant="outline">Pendente</Badge>
      {bill.total > 0 && (
        <BaseButton
          variant="outline"
          size="sm"
          isLoading={isPending}
          onClick={() => markPaid.mutate({ id: bill.accountId, data: { dueDate: dueDay } })}
        >
          Marcar como paga
        </BaseButton>
      )}
    </div>
  );
};
