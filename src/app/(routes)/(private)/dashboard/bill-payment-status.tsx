'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { Badge } from '@/components/ui/badge';
import { FN_UTILS_DATE } from '@/lib/date';
import type { BillPaymentStatusProps } from '@/types/routes-dashboard.type';
import { useBillPaymentAction } from './bill-payment.action';
import { BILL_DAY_PATTERN } from './card-bills.constant';

export const BillPaymentStatus = ({ bill }: BillPaymentStatusProps) => {
  const { markPaid, unmarkPaid, isPending } = useBillPaymentAction();

  if (!bill.dueDate) return null;
  const dueDay = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, BILL_DAY_PATTERN);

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
          onClick={() => unmarkPaid(bill.accountId, dueDay)}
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
          onClick={() => markPaid(bill.accountId, dueDay)}
        >
          Marcar como paga
        </BaseButton>
      )}
    </div>
  );
};
