'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IBillPaymentStatusProps } from '@/types/components-cards.type';
import { useBillPaymentAction, useIsBillPaymentPending } from './bill-payment.action';
import { BILL_DAY_PATTERN } from './bill-payment.constant';
import { paymentAnnouncement } from './bill-payment.helpers';

export const BillPaymentStatus = ({
  bill,
  predicted = 0,
  disabled,
  onMark,
}: IBillPaymentStatusProps) => {
  const { markPaid, unmarkPaid, isMarked, isUnmarked } = useBillPaymentAction();
  let dueDay: string | null = null;
  if (bill.dueDate) dueDay = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, BILL_DAY_PATTERN);
  const isPending = useIsBillPaymentPending(bill.accountId, dueDay);

  if (!dueDay) return null;
  const isPaid = Boolean(bill.payment);
  // Cobrança só prevista também entra no Saldo Livre: precisa poder ser baixada.
  const canMark = bill.total > 0 || predicted > 0;
  if (!isPaid && !canMark) return null;
  let label = 'Marcar como paga';
  let submit = markPaid;
  if (isPaid) {
    label = 'Desfazer pagamento';
    submit = unmarkPaid;
  }
  const handleClick = () => {
    if (!isPaid && onMark) onMark();
    submit(bill.accountId, dueDay);
  };

  return (
    <>
      {/* Antes do botão: depois dele, o space-y do pai daria margem ao botão. */}
      <span role="status" className="sr-only">
        {paymentAnnouncement({ isPaid, isMarked, isUnmarked })}
      </span>
      <BaseButton
        variant="outline"
        size="sm"
        isLoading={isPending}
        disabled={disabled}
        onClick={handleClick}
      >
        {label}
      </BaseButton>
    </>
  );
};
