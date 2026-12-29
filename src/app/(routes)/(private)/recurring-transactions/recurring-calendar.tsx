import { DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import { Section } from '@/components/cards/section';
import { WEEKDAY_LABELS } from '@/constants/calendar.constant';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IRecurringCalendarProps } from '@/types/routes-recurring-transactions.type';
import { Fragment } from 'react';
import { RecurringCalendarCell } from './recurring-calendar-cell';
import { describeRange, remainingExpense } from './recurring-calendar.helpers';
import { CALENDAR_WORDS, NEXT_DAY_PATTERN, PAID_MARK } from './recurring-transaction.constant';

export const RecurringCalendar = ({
  weeks,
  from,
  through,
  selectedDay,
  highlightedId,
  onSelectDay,
  nextIncomeDay,
}: IRecurringCalendarProps) => {
  const cells = weeks.flat();
  const selected = cells.find(({ day, entries }) => day === selectedDay && entries.length > 0);

  return (
    <Section
      title={describeRange(from, through)}
      action={
        nextIncomeDay && (
          <p className="text-xs text-muted-foreground">
            {CALENDAR_WORDS.receives} {FN_UTILS_DATE.formatDay(nextIncomeDay, NEXT_DAY_PATTERN)}
          </p>
        )
      }
      classNameContent="flex flex-col"
      className="flex flex-1 flex-col px-3"
      classNameHeader="px-3"
    >
      <div className="grid flex-1 grid-cols-7 grid-rows-[max-content] gap-1">
        {WEEKDAY_LABELS.map((label) => (
          // O rótulo de cada botão já diz a data por extenso.
          <span
            key={label}
            aria-hidden
            className="text-center text-[10px] uppercase tracking-wider text-muted-foreground"
          >
            {label}
          </span>
        ))}
        {cells.map((cell) => (
          <RecurringCalendarCell
            key={cell.day}
            cell={cell}
            isSelected={cell.day === selected?.day}
            isHighlighted={cell.entries.some(({ commitment }) => commitment.id === highlightedId)}
            onSelectDay={onSelectDay}
          />
        ))}
      </div>

      <div
        aria-live="polite"
        aria-atomic="true"
        className="mt-2 flex min-h-5 justify-between gap-2 text-sm"
      >
        {selected ? (
          <p>
            {FN_UTILS_DATE.formatDay(selected.day, DUE_DATE_PATTERN)}:{' '}
            {selected.entries.map(({ commitment, isPaid }, position) => (
              <Fragment key={commitment.id}>
                {position > 0 && ', '}
                {commitment.title}
                {isPaid && (
                  <>
                    <span aria-hidden> {PAID_MARK}</span>
                    <span className="sr-only">, {CALENDAR_WORDS.paid}</span>
                  </>
                )}
              </Fragment>
            ))}
          </p>
        ) : (
          <>
            <p className="text-muted-foreground">
              {CALENDAR_WORDS.remaining} {FN_UTILS_DATE.formatDay(through, DUE_DATE_PATTERN)}
            </p>
            <p className="font-semibold tabular-nums">
              {FN_UTILS_NUMBERS.formatCurrency(remainingExpense(weeks))}
            </p>
          </>
        )}
      </div>
    </Section>
  );
};
