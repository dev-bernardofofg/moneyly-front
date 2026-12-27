'use client';

import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IMonthColumnsProps } from '@/types/routes-card-bills.type';
import { ptBR } from 'date-fns/locale';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import {
  BILL_MONTH_PATTERN,
  BILL_TITLE_PREFIX,
  COLUMN_SPRING,
  PHASE_BAR_CLASS,
  TALLEST_COLUMN_PCT,
} from './card-bills.constant';
import { billPhase, billSituation, monthLabel } from './card-bills.helpers';

export const MonthColumns = ({ bills, owedDue, value, onChange }: IMonthColumnsProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const tallest = Math.max(0, ...bills.map((bill) => bill.total));

  // Só o contêiner rola: scrollIntoView moveria a página junto.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const chosen = list.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!chosen) return;
    list.scrollLeft = chosen.offsetLeft - (list.clientWidth - chosen.offsetWidth) / 2;
  }, [value, bills]);

  return (
    <div className="glass flex h-full min-w-0 flex-col rounded-2xl border p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-semibold">Mês a mês</h2>
        <span className="text-xs text-muted-foreground">listrado = previsto</span>
      </div>
      <div ref={listRef} className="relative mt-3 flex min-h-48 flex-1 gap-2 overflow-x-auto p-1">
        {bills.map((bill, index) => {
          const chosen = bill.dueDate === value;
          const month = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, BILL_MONTH_PATTERN, ptBR);
          const amount = FN_UTILS_NUMBERS.formatCurrency(bill.total);
          const situation = billSituation(bill, owedDue).label;
          let height = 0;
          if (tallest > 0) height = (Math.max(bill.total, 0) / tallest) * TALLEST_COLUMN_PCT;

          return (
            <button
              key={bill.dueDate}
              type="button"
              aria-pressed={chosen}
              aria-label={`${BILL_TITLE_PREFIX} ${month}, ${amount}, ${situation}`}
              onClick={() => onChange(bill.dueDate)}
              className="flex min-w-12 max-w-16 flex-1 shrink-0 flex-col items-center gap-1 rounded-md text-xs text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
            >
              <span className="flex w-full flex-1 flex-col items-center justify-end gap-1">
                <span className="whitespace-nowrap font-semibold tabular-nums text-foreground">
                  {FN_UTILS_NUMBERS.shortAmount(bill.total)}
                </span>
                <motion.span
                  initial={{ height: 0 }}
                  animate={{ height: `${height}%` }}
                  transition={COLUMN_SPRING}
                  className={cn(
                    'block min-h-[3px] w-full max-w-11 rounded-t-md transition-colors duration-300 motion-reduce:transition-none',
                    PHASE_BAR_CLASS[billPhase(bill, owedDue)],
                    chosen && 'outline-2 outline-offset-2 outline-foreground outline-solid'
                  )}
                />
              </span>
              <span className={cn(chosen && 'font-bold text-primary-strong')}>
                {monthLabel(bill.dueDate, index === 0)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
