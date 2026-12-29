import { SwapFade } from '@/components/motions/swap-fade';
import { cn } from '@/lib/utils';
import type { IShiftCalendarPanelProps } from '@/types/routes-overtime.type';
import { WEEKDAY_LABELS } from '@/constants/calendar.constant';
import { CELL_LEVEL_STYLES } from '../dashboard/period-calendar.constant';
import { formatHoursLong } from './overtime-report.helpers';
import { formatDayName } from './overtime.helpers';
import { DAY_NAME_PATTERN, MINUTES_PER_HOUR } from './overtime.constant';

export const ShiftCalendarPanel = ({
  swapKey,
  month,
  selectedDay,
  onSelectDay,
}: IShiftCalendarPanelProps) => (
  <section className="glass flex h-full min-w-0 flex-col rounded-2xl border p-4">
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="text-[17px] leading-tight font-semibold">Calendário</h2>
      <p className="text-xs text-muted-foreground">
        <span aria-hidden="true">● 2 no dia</span>
        <span className="sr-only">Ponto: 2 ou mais plantões no dia</span>
      </p>
    </div>
    <p className="text-xs text-muted-foreground">Toque em um dia para ver ou registrar</p>
    <SwapFade swapKey={swapKey} className="mt-2 flex min-h-0 flex-1 flex-col">
      <div className="grid flex-1 auto-rows-[minmax(1.5rem,1fr)] grid-cols-7 grid-rows-[14px] gap-1">
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            aria-hidden="true"
            className="text-center text-[10px] tracking-wider text-muted-foreground uppercase"
          >
            {label}
          </span>
        ))}
        {WEEKDAY_LABELS.slice(0, month.leadingBlanks).map((label) => (
          <span key={`antes-${label}`} />
        ))}
        {month.days.map((cell) => {
          let name = `${formatDayName(cell.day, DAY_NAME_PATTERN)}: sem plantão`;
          if (cell.count > 0) {
            let shifts = 'plantões';
            if (cell.count === 1) shifts = 'plantão';
            const hours = formatHoursLong(cell.minutes / MINUTES_PER_HOUR);
            name = `${formatDayName(cell.day, DAY_NAME_PATTERN)}: ${hours} em ${cell.count} ${shifts}`;
          }
          if (cell.isToday) name = `${name}, hoje`;
          const isSelected = cell.day === selectedDay;

          return (
            <button
              key={cell.day}
              type="button"
              aria-label={name}
              aria-pressed={isSelected}
              onClick={() => onSelectDay(cell.day)}
              className={cn(
                'relative cursor-pointer rounded-lg border border-transparent text-xs tabular-nums',
                'hover:border-primary-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-card',
                CELL_LEVEL_STYLES[cell.level],
                cell.isToday && 'font-bold underline underline-offset-4',
                // O vão maior deixa o anel do foco por fora do contorno do escolhido.
                isSelected
                  ? 'outline-2 outline-offset-1 outline-foreground focus-visible:ring-offset-[3px]'
                  : 'focus-visible:ring-offset-2 focus-visible:outline-hidden'
              )}
            >
              {cell.dayNumber}
              {cell.count > 1 && (
                <span
                  data-many
                  aria-hidden="true"
                  className="absolute top-1 right-1 size-[5px] rounded-full bg-current"
                />
              )}
            </button>
          );
        })}
      </div>
    </SwapFade>
  </section>
);
