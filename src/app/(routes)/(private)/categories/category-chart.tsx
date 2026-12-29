'use client';

import { useElementSize } from '@/hooks/use-element-size';
import { categoryStyle } from '@/lib/category-style';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ICategoryChartProps } from '@/types/routes-categories.type';
import { BAR_SOFT_PCT } from './category.constant';
import { categoryBars, labelsFit, shortMonth, chartGap } from './category-chart.helpers';

export const CategoryChart = ({ tile }: ICategoryChartProps) => {
  const [plotRef, plotSize] = useElementSize<HTMLDivElement>();
  const { color } = categoryStyle(tile.name);
  const { heights, averageLine } = categoryBars(tile);
  const soft = `color-mix(in srgb, ${color} ${BAR_SOFT_PCT}%, transparent)`;
  const labels = tile.columns.map(({ amount }) => {
    if (!amount) return '';
    return FN_UTILS_NUMBERS.shortAmount(amount);
  });
  const gap = chartGap(tile.columns.length);
  let showsValues = false;
  if (plotSize) showsValues = labelsFit(labels, plotSize.width);

  return (
    <div className="flex min-h-[70px] flex-1 flex-col gap-1.5 max-tablet:min-h-[104px]">
      <div ref={plotRef} className="relative min-h-8 flex-1 border-b border-border">
        <div className={cn('absolute inset-0', showsValues && 'top-[18px]')}>
          <div className="flex h-full" style={{ gap }}>
            {tile.columns.map((column, position) => {
              let height = `${heights[position]}%`;
              // Coluna que não carregou fica vazia: um toco pareceria zero.
              if (column.amount === null) height = '0';
              let fill = soft;
              if (column.isSelected) fill = color;
              return (
                <span
                  key={column.periodId}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                >
                  {showsValues && labels[position] && (
                    <span
                      className={cn(
                        'relative z-[1] mb-[3px] rounded bg-card px-0.5 text-xs leading-[15px] whitespace-nowrap text-muted-foreground',
                        column.isSelected && 'font-semibold text-foreground'
                      )}
                    >
                      {labels[position]}
                    </span>
                  )}
                  <span
                    className="w-full shrink-0 rounded-t-md transition-[height] duration-300 motion-reduce:transition-none"
                    style={{ height, backgroundColor: fill }}
                  />
                </span>
              );
            })}
          </div>
          {averageLine !== null && (
            <span
              className="absolute inset-x-0 border-t border-dashed border-foreground/50"
              style={{ bottom: `${averageLine}%` }}
            />
          )}
        </div>
      </div>
      <div className="flex text-xs text-muted-foreground" style={{ gap }}>
        {tile.columns.map((column) => (
          <span
            key={column.periodId}
            className={cn(
              'min-w-0 flex-1 text-center',
              column.isSelected && 'font-semibold text-foreground'
            )}
          >
            {shortMonth(column.month)}
          </span>
        ))}
      </div>
    </div>
  );
};
