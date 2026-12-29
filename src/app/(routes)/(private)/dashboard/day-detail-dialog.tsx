'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IDayDetailDialogProps } from '@/types/routes-dashboard.type';
import { BillRow } from './bill-row';
import { CardEventRow } from './card-event-row';
import { PENDING_LABEL } from './card-bills.constant';
import { billKey } from './card-bills.helpers';
import { LastPaidBill } from './last-paid-bill';
import { DAY_WORDS_PATTERN } from '@/constants/calendar.constant';
import { FN_UTILS_DATE } from '@/lib/date';
import { SALARY_LABELS, WEEKDAY_NAME_PATTERN } from './period-calendar.constant';
import { dayBills, predictedCharges, previousCredit } from './period-calendar.helpers';

export const DayDetailDialog = ({
  cell,
  expenses,
  bills,
  events,
  nextPayment,
  onClose,
  onCloseAutoFocus,
}: IDayDetailDialogProps) => {
  if (!cell) return null;

  const money = FN_UTILS_NUMBERS.formatCurrency;
  const { rows, unmatched } = dayBills(cell, bills);
  const others = cell.entries.filter(({ kind }) => kind !== 'card_bill');
  const hasBills = rows.length + unmatched.length + cell.paidBills.length > 0;
  const isEmpty =
    !hasBills && !cell.isPayday && !cell.isMissing && expenses.length + others.length === 0;
  const close = () => onClose(cell.day);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{FN_UTILS_DATE.formatDayWords(cell.day, DAY_WORDS_PATTERN)}</DialogTitle>
          <DialogDescription>
            {FN_UTILS_DATE.formatDayWords(cell.day, WEEKDAY_NAME_PATTERN)}
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-4 text-sm">
          {isEmpty && <p className="text-muted-foreground">Nada neste dia.</p>}
          {cell.isMissing && <p className="text-muted-foreground">Sem extrato neste dia.</p>}
          {cell.isPayday && nextPayment && (
            <p className="flex items-center justify-between gap-3 font-medium text-primary-strong">
              <span>{nextPayment.overtime > 0 ? SALARY_LABELS.overtime : SALARY_LABELS.plain}</span>
              <span className="tabular-nums">+ {money(nextPayment.total)}</span>
            </p>
          )}

          {expenses.length > 0 && (
            <section>
              <h3 className="flex justify-between gap-3 font-semibold">
                <span>Gastos do dia</span>
                <span className="tabular-nums">{money(cell.spent)}</span>
              </h3>
              <ul aria-label="Gastos do dia">
                {expenses.map(({ id, title, amount, category }) => (
                  <li key={id} className="flex items-baseline gap-3 py-1">
                    <span className="min-w-0 flex-1 truncate">{title}</span>
                    <span className="shrink-0 text-muted-foreground">{category.name}</span>
                    <span className="shrink-0 tabular-nums">{money(amount)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {others.length > 0 && (
            <section>
              <h3 className="font-semibold">Entradas e saídas</h3>
              <ul aria-label="Entradas e saídas">
                {others.map(({ kind, name, amount, isPending }, index) => (
                  <li key={`${kind}:${name}:${index}`} className="flex items-baseline gap-3 py-1">
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    {isPending && (
                      <span className="shrink-0 text-muted-foreground">{PENDING_LABEL}</span>
                    )}
                    <span
                      className={cn(
                        'shrink-0 tabular-nums',
                        kind === 'income' ? 'text-income-strong' : 'text-expense-strong'
                      )}
                    >
                      {kind === 'income' ? '+' : '−'} {money(amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {hasBills && (
            <section>
              <h3 className="font-semibold">Faturas</h3>
              <ul aria-label="Faturas do dia">
                {rows.map(({ bill, isPending }) => (
                  <BillRow
                    key={billKey(bill)}
                    bill={bill}
                    isPending={isPending}
                    predicted={predictedCharges(bill, events)}
                    credit={previousCredit(bill, events)}
                  />
                ))}
                {unmatched.map((entry) => (
                  <CardEventRow
                    key={`${entry.accountId}:${entry.day}`}
                    entry={entry}
                    onPaid={close}
                  />
                ))}
                {cell.paidBills.map((paid) => (
                  <li key={`${paid.accountId}:${paid.lastPaid.dueDate}`} className="py-2.5">
                    <p className="text-[15px]">{paid.name}</p>
                    <LastPaidBill
                      accountId={paid.accountId}
                      name={paid.name}
                      lastPaid={paid.lastPaid}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
