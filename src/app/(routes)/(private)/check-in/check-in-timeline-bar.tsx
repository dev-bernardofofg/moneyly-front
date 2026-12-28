import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICheckInTimelineBarProps } from '@/types/routes-check-in.type';
import { GAP_DAY_PATTERN } from './check-in-timeline.constant';
import { mergeBoxes } from './check-in-timeline.helpers';

// Largura e altura vão em variável: o valor inline venceria o ponto de partida da transição.
export const CheckInTimelineBar = ({ row }: ICheckInTimelineBarProps) => (
  <div
    aria-hidden
    className="relative h-[30px] overflow-hidden rounded-[9px] bg-foreground/5 md:h-[38px]"
  >
    {row.covered && (
      <span
        className="absolute inset-y-0 bg-foreground/15"
        style={{ left: `${row.covered.left}%`, width: `${row.covered.width}%` }}
      />
    )}
    {row.missing.map((box) => (
      <span
        key={box.left}
        className="absolute inset-y-0 bg-hatch"
        style={{ left: `${box.left}%`, width: `${box.width}%` }}
      />
    ))}
    {mergeBoxes(row.filled).map((box) => (
      <span
        key={box.left}
        data-filled="true"
        className="absolute inset-y-0 w-(--span) bg-primary/25 transition-[width] duration-900 ease-out starting:w-0 motion-reduce:transition-none"
        style={{ left: `${box.left}%`, '--span': `${box.width}%` } as React.CSSProperties}
      />
    ))}
    {row.columns.map((column) => (
      <span
        key={column.day}
        title={`${FN_UTILS_DATE.formatDay(column.day, GAP_DAY_PATTERN)}: ${FN_UTILS_NUMBERS.formatCurrency(column.amount)}`}
        className="absolute bottom-0 h-(--rise) min-w-[3px] rounded-t-[2px] bg-primary-strong transition-[height] delay-300 duration-600 ease-out starting:h-0 motion-reduce:transition-none"
        style={
          {
            left: `${column.left}%`,
            width: `calc(${column.width}% - 2px)`,
            '--rise': `${column.height}%`,
          } as React.CSSProperties
        }
      />
    ))}
  </div>
);
