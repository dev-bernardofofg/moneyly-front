'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { LastPaidBillProps } from '@/types/routes-dashboard.type';
import { useBillPaymentAction } from '@/components/cards/bill-payment.action';
import { BILL_DAY_PATTERN, DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';

// Fatura anterior à mostrada: sem esta linha, marcar como paga tiraria o "Desfazer" da tela.
export const LastPaidBill = ({ accountId, name, lastPaid }: LastPaidBillProps) => {
  const { unmarkPaid, isPending } = useBillPaymentAction();
  const due = FN_UTILS_DATE.formatInBusinessTZ(lastPaid.dueDate, DUE_DATE_PATTERN);

  return (
    <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
      <span>
        Última paga: {due} · {FN_UTILS_NUMBERS.formatCurrency(lastPaid.total)}
      </span>
      <BaseButton
        variant="link"
        size="sm"
        className="px-0 text-foreground underline"
        isLoading={isPending}
        aria-label={`Desfazer pagamento da fatura de ${due} do ${name}`}
        onClick={() =>
          unmarkPaid(
            accountId,
            FN_UTILS_DATE.formatInBusinessTZ(lastPaid.dueDate, BILL_DAY_PATTERN)
          )
        }
      >
        Desfazer
      </BaseButton>
    </div>
  );
};
