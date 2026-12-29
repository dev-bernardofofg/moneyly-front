import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import { DAY_NUMBER_PATTERN } from '@/constants/calendar.constant';
import type { IPeriodCalendarCellProps } from '@/types/routes-dashboard.type';
import { Check, Clock, CreditCard } from 'lucide-react';
import { PENDING_LABEL } from './card-bills.constant';
import { CELL_LEVEL_STYLES, CELL_WORDS, MAX_COLORED_LEVEL } from './period-calendar.constant';
import { describeCell, hasCellContent, sumByFlow } from './period-calendar.helpers';

// No celular só cabem a cor e as marcas: o valor aparece a partir de sm.
// De lg a xl a célula é a mais estreita do desktop: R$ 15.000 só cabe sem o "R$" e menor.
export const PeriodCalendarCell = ({ cell, onOpen }: IPeriodCalendarCellProps) => {
  const whole = FN_UTILS_NUMBERS.formatWholeAmount;
  const { income, outgoing } = sumByFlow(cell.entries);
  const isColored = cell.level <= MAX_COLORED_LEVEL;
  const hasOpenBill = cell.bills.some(({ payment }) => !payment);
  const hasPaidBill = cell.paidBills.length > 0 || cell.bills.some(({ payment }) => payment);
  const hasPending = cell.entries.some(({ isPending }) => isPending);

  return (
    <button
      type="button"
      aria-label={describeCell(cell)}
      disabled={!cell.inRange && !hasCellContent(cell)}
      onClick={(event) => onOpen(cell.day, event.currentTarget)}
      className={cn(
        'flex min-h-[52px] min-w-0 flex-col justify-between rounded-[10px] border border-transparent px-0.5 py-1 text-left text-[10px] leading-tight sm:px-1.5 lg:px-1 xl:px-1.5',
        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring enabled:cursor-pointer enabled:hover:ring-1 enabled:hover:ring-muted-foreground',
        cell.inRange && !cell.isMissing && CELL_LEVEL_STYLES[cell.level],
        cell.isMissing && 'border-dashed border-muted-foreground/50 text-muted-foreground',
        !cell.inRange && 'text-muted-foreground disabled:opacity-40',
        cell.isToday && 'border-2 border-foreground',
        cell.isPayday && 'border-2 border-primary-strong'
      )}
    >
      <span className="flex w-full items-center justify-between gap-0.5">
        <span>{FN_UTILS_DATE.formatDay(cell.day, DAY_NUMBER_PATTERN)}</span>
        {hasOpenBill && (
          <>
            <CreditCard className="size-2.5 sm:hidden" aria-hidden />
            <span className="hidden truncate sm:inline">{CELL_WORDS.bill}</span>
          </>
        )}
        {hasPaidBill && (
          <>
            <Check className="size-2.5 sm:hidden" aria-hidden />
            <span className="hidden truncate sm:inline">{CELL_WORDS.paid}</span>
          </>
        )}
      </span>

      <span className="flex w-full min-w-0 flex-col font-semibold tabular-nums sm:text-xs lg:text-[11px] xl:text-xs">
        {cell.isToday && <span>{CELL_WORDS.today}</span>}
        {cell.isPayday && (
          <span className={cn(isColored && 'text-primary-strong')}>{CELL_WORDS.payday}</span>
        )}
        {cell.spent > 0 && (
          <span className={cn('hidden truncate sm:block', isColored && 'text-foreground')}>
            <span className="lg:hidden xl:inline">R$ </span>
            {whole(cell.spent)}
          </span>
        )}
        {income > 0 && (
          <span className={cn('truncate', isColored && 'text-income-strong')}>
            +<span className="hidden sm:inline">{whole(income)}</span>
          </span>
        )}
        {outgoing > 0 && (
          <span className={cn('truncate', isColored && 'text-expense-strong')}>
            −<span className="hidden sm:inline">{whole(outgoing)}</span>
          </span>
        )}
        {hasPending && (
          <>
            <Clock className="size-2.5 sm:hidden" aria-hidden />
            <span className="hidden truncate sm:inline">{PENDING_LABEL}</span>
          </>
        )}
      </span>
    </button>
  );
};
