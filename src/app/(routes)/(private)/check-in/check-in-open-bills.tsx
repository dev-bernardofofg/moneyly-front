'use client';

import { maskMoney } from '@/components/forms/base-input.helpers';
import { Input } from '@/components/ui/input';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { CheckInOpenBillsProps } from '@/types/routes-check-in.type';
import { OPEN_BILL_HINT, OPEN_BILL_LABEL } from './check-in.constant';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const CheckInOpenBills = ({ cards, values, disabled, onChange }: CheckInOpenBillsProps) => (
  <section className="rounded-2xl border border-border bg-card p-6">
    <h2 className="text-[17px] font-semibold">Faturas abertas</h2>
    <p className="text-[13px] text-muted-foreground">Opcional. Confira no app do banco</p>
    <ul>
      {cards.map((card) => {
        const inputId = `open-bill-${card.accountId}`;
        // O rótulo se repete entre cartões: nome e vencimento entram na descrição do campo.
        let describedBy = `${inputId}-card ${inputId}-hint`;
        let informed = '';
        if (card.amount !== null && card.informedAt) {
          const informedOn = FN_UTILS_DATE.formatInBusinessTZ(card.informedAt, 'dd/MM');
          informed = `informado ${money(card.amount)} em ${informedOn}`;
          describedBy = `${describedBy} ${inputId}-informed`;
        }
        return (
          <li key={card.accountId} className="mt-4 space-y-2 border-t border-border pt-4">
            <div id={`${inputId}-card`} className="flex items-baseline justify-between gap-3">
              <p className="truncate text-[15px] font-medium">{card.name}</p>
              <p className="shrink-0 text-[13px] text-muted-foreground tabular-nums">
                vence {FN_UTILS_DATE.formatInBusinessTZ(card.dueDate, 'dd/MM')}
              </p>
            </div>
            <label htmlFor={inputId} className="block text-sm">
              {OPEN_BILL_LABEL}
            </label>
            <p id={`${inputId}-hint`} className="text-[13px] text-muted-foreground">
              {OPEN_BILL_HINT}
            </p>
            <div className="relative rounded-[10px] border border-border bg-card pl-8 focus-within:border-primary-strong focus-within:ring-[3px] focus-within:ring-primary-strong/30">
              <span
                aria-hidden
                className="absolute left-3 top-1/2 -translate-y-1/2 font-medium text-muted-foreground"
              >
                R$
              </span>
              <Input
                id={inputId}
                aria-describedby={describedBy}
                inputMode="numeric"
                placeholder="0,00"
                disabled={disabled}
                value={values[card.accountId] || ''}
                onChange={(event) => onChange(card.accountId, maskMoney(event.target.value))}
                className="h-10 border-none bg-transparent shadow-none focus-visible:ring-0"
              />
            </div>
            {informed && (
              <p
                id={`${inputId}-informed`}
                className="text-[13px] text-muted-foreground tabular-nums"
              >
                {informed}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  </section>
);
