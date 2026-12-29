import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IMonthColumnsPanelProps } from '@/types/routes-overtime.type';
import { formatHoursLong } from './overtime-report.helpers';
import {
  capitalizeFirst,
  formatHoursShort,
  formatMonth,
  monthKey,
  totalAmount,
  totalMinutes,
} from './overtime.helpers';
import {
  COLUMN_HEIGHT_PERCENT,
  MINUTES_PER_HOUR,
  MONTH_SHORT_PATTERN,
  MONTH_TITLE_PATTERN,
  NO_SHIFT_MARK,
} from './overtime.constant';

export const MonthColumnsPanel = ({
  history,
  viewed,
  average,
  onSelect,
}: IMonthColumnsPanelProps) => {
  const columns = history.map(({ monthYear, records }) => ({
    monthYear,
    key: monthKey(monthYear),
    minutes: totalMinutes(records),
    amount: totalAmount(records),
  }));
  // O mínimo de 1 evita dividir por zero numa janela sem nenhum plantão.
  const biggest = Math.max(1, ...columns.map((column) => column.minutes));
  const viewedKey = monthKey(viewed);

  return (
    <section className="glass flex h-full min-w-0 flex-col rounded-2xl border p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[17px] leading-tight font-semibold">Mês a mês</h2>
        {average && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {`média ${formatHoursShort(average.minutes)}`}
          </p>
        )}
      </div>
      <div className="mt-2 grid min-h-40 flex-1 grid-cols-8 gap-1 sm:gap-1.5">
        {columns.map((column) => {
          const isViewed = column.key === viewedKey;
          const title = capitalizeFirst(formatMonth(column.monthYear, MONTH_TITLE_PATTERN));
          const hours = formatHoursLong(column.minutes / MINUTES_PER_HOUR);
          let height = 0;
          let value = NO_SHIFT_MARK;
          if (column.minutes > 0) {
            const { min, max } = COLUMN_HEIGHT_PERCENT;
            height = Math.max(min, (column.minutes / biggest) * max);
            value = formatHoursShort(column.minutes);
          }

          return (
            <button
              key={column.key}
              type="button"
              aria-label={`${title}: ${hours}, ${FN_UTILS_NUMBERS.formatCurrency(column.amount)}`}
              aria-pressed={isViewed}
              onClick={() => onSelect(column.monthYear)}
              className={cn(
                'flex min-h-0 min-w-0 cursor-pointer flex-col items-center gap-1 rounded-[10px] px-0.5 py-1',
                'hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
                isViewed && 'bg-muted'
              )}
            >
              <span className="flex min-h-0 w-full flex-1 flex-col items-center justify-end">
                <span className="mb-1 text-[11px] font-semibold tabular-nums sm:text-xs">
                  {value}
                </span>
                <span
                  data-testid="month-bar"
                  style={{ height: `${height}%` }}
                  className={cn(
                    'w-4/5 max-w-[34px] rounded-t-[5px] transition-[height] motion-reduce:transition-none',
                    isViewed ? 'bg-primary-strong' : 'bg-primary-strong/34'
                  )}
                />
              </span>
              <span
                className={cn(
                  'text-[11px]',
                  isViewed ? 'font-semibold text-foreground' : 'text-muted-foreground'
                )}
              >
                {formatMonth(column.monthYear, MONTH_SHORT_PATTERN)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
