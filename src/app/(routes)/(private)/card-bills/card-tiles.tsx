'use client';

import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import {
  LIMIT_SUFFIX,
  LOADING_LABEL,
  UNAVAILABLE_AMOUNT,
  UNAVAILABLE_LABEL,
} from '@/constants/card-bills.constant';
import { limitUsedPct } from '@/components/cards/card-limit.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICardTilesProps } from '@/types/routes-card-bills.type';
import { CELL_SEPARATOR, DUE_PREFIX } from './card-bills.constant';
import { describeClosing } from './card-bills.helpers';

export const CardTiles = ({ cards, value, total, isLoading, onChange }: ICardTilesProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const today = FN_UTILS_DATE.today();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <span className="text-sm text-muted-foreground">A pagar</span>
        {isLoading ? (
          <Skeleton className="h-6 w-24" />
        ) : (
          <span className="text-base font-semibold tabular-nums">
            {total === null ? UNAVAILABLE_AMOUNT : money(total)}
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 gap-2 tablet:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        {cards.map(({ id, name, bill }) => {
          let amount = UNAVAILABLE_AMOUNT;
          let due: string | null = null;
          let closing: string | null = null;
          let used: number | null = null;
          if (bill) {
            amount = money(bill.total);
            closing = describeClosing(bill.closingDate, today);
            used = limitUsedPct(bill.limit);
          }
          if (bill?.dueDate) {
            const day = FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, DUE_DATE_PATTERN);
            due = `${DUE_PREFIX} ${day}`;
          }
          let spoken = UNAVAILABLE_LABEL;
          if (isLoading) spoken = LOADING_LABEL;
          if (bill) spoken = amount;
          let usage: string | null = null;
          let usageDetail: string | null = null;
          if (used !== null) usage = `${used}% ${LIMIT_SUFFIX}`;
          if (usage && bill?.limit) usageDetail = `${usage} de ${money(bill.limit.total)}`;

          return (
            <button
              key={id}
              type="button"
              aria-pressed={id === value}
              aria-label={[name, spoken, due, closing, usage].filter(Boolean).join(', ')}
              onClick={() => onChange(id)}
              className="glass flex min-w-0 flex-col gap-1 rounded-2xl border px-4 py-3 text-left aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-primary-strong aria-pressed:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-pressed:focus-visible:outline-offset-2 tablet:py-4"
            >
              <span className="flex items-baseline justify-between gap-2 tablet:flex-col tablet:items-start">
                <span className="min-w-0 max-w-full truncate text-sm font-semibold">{name}</span>
                {isLoading ? (
                  <Skeleton className="h-7 w-24 shrink-0 tablet:h-8" />
                ) : (
                  <span className="shrink-0 text-lg font-bold tabular-nums tablet:text-2xl">
                    {amount}
                  </span>
                )}
              </span>
              <span className="text-xs text-muted-foreground">
                {[due, closing].filter(Boolean).join(CELL_SEPARATOR)}
              </span>
              {used !== null && (
                <Progress
                  aria-hidden="true"
                  value={Math.min(Math.max(used, 0), 100)}
                  className="mt-1 h-1.5 bg-primary-strong/20 *:bg-primary-strong"
                />
              )}
              {usageDetail && (
                <span className="hidden text-xs text-muted-foreground tablet:block">
                  {usageDetail}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
