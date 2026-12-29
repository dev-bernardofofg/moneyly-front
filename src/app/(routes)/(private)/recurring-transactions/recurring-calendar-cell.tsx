import { DAY_NUMBER_PATTERN } from '@/constants/calendar.constant';
import { categoryStyle } from '@/lib/category-style';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IRecurringCalendarCellProps } from '@/types/routes-recurring-transactions.type';
import { describeCommitmentCell } from './recurring-calendar.helpers';
import { MAX_CELL_ICONS, PAID_MARK } from './recurring-transaction.constant';

// No celular só cabem o dia, os ícones e os sinais: o valor aparece a partir de sm.
export const RecurringCalendarCell = ({
  cell,
  isSelected,
  isHighlighted,
  onSelectDay,
}: IRecurringCalendarCellProps) => {
  const { day, inRange, isPast, isToday, entries, income, expense } = cell;
  const whole = FN_UTILS_NUMBERS.formatWholeAmount;
  const hidden = entries.length - MAX_CELL_ICONS;
  const isAllPaid = entries.every(({ isPaid }) => isPaid);
  const number = FN_UTILS_DATE.formatDay(day, DAY_NUMBER_PATTERN);
  const classes = cn(
    'flex min-h-[52px] min-w-0 flex-col justify-between rounded-[10px] border border-transparent px-0.5 py-1 text-left text-[10px] leading-tight sm:px-1',
    inRange && 'bg-foreground/5',
    (isPast || !inRange) && 'text-muted-foreground',
    !inRange && 'opacity-40',
    isToday && 'border-2 border-foreground'
  );

  // Dia sem item não tem o que abrir nem o que dizer: os botões já dizem a data por extenso.
  if (entries.length === 0) {
    return (
      <div aria-hidden className={classes}>
        {number}
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={describeCommitmentCell(cell)}
      aria-pressed={isSelected}
      aria-current={isToday ? 'date' : undefined}
      onClick={() => onSelectDay(isSelected ? null : day)}
      className={cn(
        classes,
        'cursor-pointer bg-foreground/10 hover:ring-1 hover:ring-muted-foreground',
        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
        isSelected && 'bg-primary-strong/14',
        // A borda de hoje vence a da seleção, que ainda se vê no fundo e no número.
        isSelected && !isToday && 'border-2 border-primary-strong',
        // Tracejado, e não só cor. Vem depois do outline-hidden do foco para continuar visível.
        isHighlighted &&
          'outline-2 outline-dashed outline-primary-strong focus-visible:outline-dashed'
      )}
    >
      <span className="flex w-full items-center justify-between gap-0.5">
        <span className={cn(isSelected && 'font-bold underline')}>{number}</span>
        {isAllPaid && <span>{PAID_MARK}</span>}
      </span>

      <span className="flex w-full flex-wrap items-center gap-0.5">
        {entries.slice(0, MAX_CELL_ICONS).map(({ commitment }) => {
          const { Icon, color } = categoryStyle(commitment.categoryName);
          return (
            <Icon key={commitment.id} className="size-2.5 shrink-0" style={{ color }} aria-hidden />
          );
        })}
        {hidden > 0 && <span>+{hidden}</span>}
      </span>

      <span className="flex w-full min-w-0 flex-col font-semibold tabular-nums">
        {income > 0 && (
          <span className="truncate text-income-strong">
            +<span className="hidden sm:inline">{whole(income)}</span>
          </span>
        )}
        {expense > 0 && (
          <span className="truncate">
            −<span className="hidden sm:inline">{whole(expense)}</span>
          </span>
        )}
      </span>
    </button>
  );
};
