import { categoryStyle } from '@/lib/category-style';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ICategoryColumnsProps } from '@/types/routes-categories.type';
import {
  BAR_SOFT_PCT,
  COLUMNS_GROUP_LABEL,
  UNAVAILABLE_AMOUNT,
  UNAVAILABLE_VALUE_WORDS,
  columnName,
} from './category.constant';
import { categoryBars, shortMonth } from './category-chart.helpers';

export const CategoryColumns = ({ tile, selectableIds, onSelectPeriod }: ICategoryColumnsProps) => {
  const { color } = categoryStyle(tile.name);
  const { heights, averageLine } = categoryBars(tile);
  const soft = `color-mix(in srgb, ${color} ${BAR_SOFT_PCT}%, transparent)`;

  return (
    <div
      role="group"
      aria-label={`${tile.name} ${COLUMNS_GROUP_LABEL}`}
      className="relative flex min-h-[170px] flex-1 gap-1.5"
    >
      {tile.columns.map((column, position) => {
        let value = UNAVAILABLE_VALUE_WORDS;
        let short = UNAVAILABLE_AMOUNT;
        let height = '0';
        if (column.amount !== null) {
          value = FN_UTILS_NUMBERS.formatCurrency(column.amount);
          short = FN_UTILS_NUMBERS.shortAmount(column.amount);
          height = `${heights[position]}%`;
        }
        let fill = soft;
        if (column.isSelected) fill = color;
        return (
          <button
            key={column.periodId}
            type="button"
            aria-label={columnName(column.month, value)}
            aria-pressed={column.isSelected}
            disabled={!selectableIds.includes(column.periodId)}
            onClick={() => onSelectPeriod(column.periodId)}
            className={cn(
              'flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-lg disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid',
              column.isSelected ? 'font-semibold' : 'text-muted-foreground'
            )}
          >
            <span aria-hidden className="relative w-full flex-1">
              <span
                className="absolute inset-x-0 bottom-0 rounded-t-md transition-[height] duration-300 motion-reduce:transition-none"
                style={{ height, backgroundColor: fill }}
              />
            </span>
            <span aria-hidden className="h-3.5 text-[11.5px] leading-3.5">
              {shortMonth(column.month)}
            </span>
            <span aria-hidden className="h-3.5 text-[10.5px] leading-3.5 whitespace-nowrap">
              {short}
            </span>
          </button>
        );
      })}
      {averageLine !== null && (
        // bottom-9 = os dois rótulos e os vãos: a linha usa a mesma altura das colunas.
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bottom-9">
          <span
            className="absolute inset-x-0 border-t border-dashed border-foreground/55"
            style={{ bottom: `${averageLine}%` }}
          />
        </span>
      )}
    </div>
  );
};
