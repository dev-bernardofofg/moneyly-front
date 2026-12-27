'use client';

import { BillPaymentStatus } from '@/components/cards/bill-payment-status';
import { DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import { DeltaPill } from '@/components/cards/delta-pill';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { Badge } from '@/components/ui/badge';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IBillDetailProps } from '@/types/routes-card-bills.type';
import { ptBR } from 'date-fns/locale';
import { BillCategories } from './bill-categories';
import { BillInstallments } from './bill-installments';
import {
  BILL_MONTH_PATTERN,
  BILL_TITLE_PREFIX,
  DUE_PREFIX,
  INFORMED_NOTE,
  PROJECTED_NOTE,
  SITUATION_BADGE,
} from './card-bills.constant';
import {
  billPhase,
  billSituation,
  canSettleBill,
  closedDeltaPct,
  hasPostedPurchases,
  isInformedTotal,
  monthLabel,
} from './card-bills.helpers';

export const BillDetail = ({
  accountId,
  cardName,
  disabled,
  bill,
  bills,
  items,
  owedDue,
  onMarked,
}: IBillDetailProps) => {
  const month = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, BILL_MONTH_PATTERN, ptBR);
  const dueDay = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, DUE_DATE_PATTERN);
  const situation = billSituation(bill, owedDue);
  const pill = describeFlowDelta(closedDeltaPct(bills, bill.dueDate), 'expense');
  const previous = bills[bills.findIndex((other) => other.dueDate === bill.dueDate) - 1];
  const onlyForecast = billPhase(bill, owedDue) === 'forecast' && bill.status === 'projected';

  return (
    <div className="glass flex h-full min-w-0 flex-col items-start gap-2 rounded-2xl border p-5">
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold">
            {BILL_TITLE_PREFIX} {month}
          </h2>
          <p className="truncate text-xs text-muted-foreground">{cardName}</p>
        </div>
        <Badge variant={SITUATION_BADGE[situation.tone]}>{situation.label}</Badge>
      </div>
      <p className="text-2xl font-bold tabular-nums">
        {FN_UTILS_NUMBERS.formatCurrency(bill.total)}
      </p>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>
          {DUE_PREFIX} {dueDay}
        </span>
        {pill && previous && (
          <>
            <DeltaPill pill={pill} />
            <span>que {monthLabel(previous.dueDate, false)}</span>
          </>
        )}
      </div>
      {hasPostedPurchases(bill) ? (
        // A chave fecha a lista ao trocar de mês ou de cartão.
        <BillCategories key={`parts:${accountId}:${bill.dueDate}`} bill={bill} items={items} />
      ) : (
        <BillInstallments bill={bill} items={items} />
      )}
      {isInformedTotal(bill) && <p className="text-xs text-muted-foreground">{INFORMED_NOTE}</p>}
      {onlyForecast && <p className="text-xs text-muted-foreground">{PROJECTED_NOTE}</p>}
      {canSettleBill(bill, owedDue) && (
        // A chave troca a instância: a resposta de uma fatura não pode valer para outra.
        <BillPaymentStatus
          key={`${accountId}:${bill.dueDate}`}
          bill={{ accountId, dueDate: bill.dueDate, payment: bill.payment, total: bill.total }}
          predicted={bill.projected}
          disabled={disabled}
          onMarked={onMarked}
        />
      )}
    </div>
  );
};
