'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICardEventRowProps } from '@/types/routes-dashboard.type';
import { useBillPaymentAction } from '@/components/cards/bill-payment.action';
import { DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import { PENDING_LABEL } from './card-bills.constant';

export const CardEventRow = ({ entry, onPaid }: ICardEventRowProps) => {
  const { accountId, name, amount, day, isPending } = entry;
  const { markPaid, isPending: isSaving } = useBillPaymentAction({
    undo: { billName: name, onOffered: onPaid },
  });

  return (
    <li className="space-y-2 py-2.5">
      <p className="flex items-center gap-3 text-[15px]">
        <span className="w-12 shrink-0 text-sm tabular-nums text-muted-foreground">
          <span className="sr-only">Vence </span>
          <span>{FN_UTILS_DATE.formatDay(day, DUE_DATE_PATTERN)}</span>
        </span>
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className="shrink-0 font-medium tabular-nums">
          {FN_UTILS_NUMBERS.formatCurrency(amount)}
        </span>
      </p>
      {isPending && <p className="text-sm text-muted-foreground">{PENDING_LABEL}</p>}
      {accountId && (
        <BaseButton
          variant="outline"
          size="sm"
          isLoading={isSaving}
          // `day` já é o vencimento em São Paulo: formatar de novo voltaria um dia.
          onClick={() => markPaid(accountId, day)}
        >
          Marcar como paga
        </BaseButton>
      )}
    </li>
  );
};
