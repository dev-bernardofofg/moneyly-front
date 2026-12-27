'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { FN_UTILS_DATE } from '@/lib/date';
import type { BillPaymentStatusProps } from '@/types/components-cards.type';
import { useBillPaymentAction } from './bill-payment.action';
import { BILL_DAY_PATTERN } from './bill-payment.constant';

export const BillPaymentStatus = ({
  bill,
  predicted = 0,
  disabled,
  onMarked,
}: BillPaymentStatusProps) => {
  const { markPaid, unmarkPaid, isPending } = useBillPaymentAction({ onMarked });

  if (!bill.dueDate) return null;
  const dueDay = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, BILL_DAY_PATTERN);

  if (bill.payment) {
    return (
      <BaseButton
        variant="outline"
        size="sm"
        isLoading={isPending}
        disabled={disabled}
        onClick={() => unmarkPaid(bill.accountId, dueDay)}
      >
        Desfazer pagamento
      </BaseButton>
    );
  }

  // Cobrança só prevista também entra no Saldo Livre: precisa poder ser baixada.
  if (bill.total <= 0 && predicted <= 0) return null;
  return (
    <BaseButton
      variant="outline"
      size="sm"
      isLoading={isPending}
      disabled={disabled}
      onClick={() => markPaid(bill.accountId, dueDay)}
    >
      Marcar como paga
    </BaseButton>
  );
};
