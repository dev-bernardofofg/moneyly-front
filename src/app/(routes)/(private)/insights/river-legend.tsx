'use client';

import { cn } from '@/lib/utils';
import type { IRiverLegendProps } from '@/types/routes-insights.type';
import { blockName } from './river-labels.helpers';
import { legendSeries, litSeriesId, periodIndex } from './river.helpers';

export const RiverLegend = ({
  river,
  activeSeriesId,
  selectedPeriodId,
  onSelectSeries,
}: IRiverLegendProps) => {
  const index = periodIndex(river, selectedPeriodId);
  const lit = litSeriesId({ river, activeSeriesId });

  return (
    // O recuo desconta o respiro do botão: a primeira marca fica na borda do gráfico.
    <ul className="-ml-[7px] flex flex-wrap gap-x-0.5">
      {legendSeries({ river, index, litId: lit }).map((series) => {
        const pressed = lit === series.id;
        return (
          <li key={series.id}>
            <button
              type="button"
              aria-pressed={pressed}
              aria-label={blockName({
                series: series.name,
                period: river.periods[index].name,
                cents: series.amounts[index],
              })}
              onClick={() => onSelectSeries(pressed ? null : series.id)}
              className={cn(
                'focus-visible:outline-ring flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-1.5 text-xs focus-visible:outline-2 md:min-h-8',
                pressed
                  ? 'border-foreground bg-muted text-foreground font-semibold'
                  : 'text-muted-foreground hover:bg-muted border-transparent'
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'size-2.5 shrink-0 rounded-sm',
                  series.dashed && 'border-muted-foreground border border-dashed'
                )}
                style={series.dashed ? undefined : { backgroundColor: series.color }}
              />
              {series.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
};
