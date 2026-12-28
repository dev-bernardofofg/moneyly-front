'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { COMPACT_CHART_WIDTH } from '@/constants/chart.constant';
import { useElementSize } from '@/hooks/use-element-size';
import { useIsMobile } from '@/hooks/use-mobile';
import type { IRiverChartProps } from '@/types/routes-insights.type';
import {
  CHART_HEIGHT,
  COMPACT_CHART_HEIGHT,
  HEADER_GAP,
  HEADER_HEIGHT,
  RIVER_LABEL,
} from './insights.constant';
import { RiverBlock } from './river-block';
import {
  blockName,
  headerNeed,
  periodHeader,
  periodName,
  ribbonName,
} from './river-labels.helpers';
import { headerSlot, layoutRiver } from './river-layout.helpers';
import { RiverPeriod } from './river-period';
import { RiverRibbon } from './river-ribbon';
import { drawnSeries, litSeriesId, periodIndex, shapeState } from './river.helpers';

export const RiverChart = ({
  river,
  activeSeriesId,
  selectedPeriodId,
  selectableIds,
  onSelectSeries,
  onSelectPeriod,
}: IRiverChartProps) => {
  const [boxRef, boxSize] = useElementSize<HTMLDivElement>();
  const isMobile = useIsMobile();

  if (!boxSize) {
    // Antes de medir só se sabe se a tela é de celular.
    let height = CHART_HEIGHT;
    if (isMobile) height = COMPACT_CHART_HEIGHT;
    return (
      <div ref={boxRef}>
        <Skeleton className="w-full" style={{ height }} />
      </div>
    );
  }

  const { width } = boxSize;
  const compact = isMobile || width < COMPACT_CHART_WIDTH;
  const { height, columns, blocks, ribbons } = layoutRiver({
    river,
    width,
    compact,
    selectedPeriodId,
  });
  const series = new Map(drawnSeries(river).map((item) => [item.id, item]));
  const periods = new Map(river.periods.map((period, index) => [period.id, { period, index }]));
  const lit = litSeriesId({ river, activeSeriesId });
  const selectedId = river.periods[periodIndex(river, selectedPeriodId)]?.id;
  const toggle = (seriesId: string) => {
    if (lit === seriesId) return onSelectSeries(null);
    onSelectSeries(seriesId);
  };

  return (
    <div ref={boxRef} className="relative">
      <svg
        role="group"
        aria-label={RIVER_LABEL}
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block"
      >
        {ribbons.map((ribbon) => {
          const item = series.get(ribbon.seriesId)!;
          return (
            <RiverRibbon
              key={`${ribbon.seriesId}:${ribbon.fromPeriodId}`}
              path={ribbon.path}
              color={item.color}
              title={ribbonName({
                series: item.name,
                from: periods.get(ribbon.fromPeriodId)!.period.name,
                to: periods.get(ribbon.toPeriodId)!.period.name,
              })}
              state={shapeState(lit, ribbon.seriesId)}
              onTap={() => toggle(ribbon.seriesId)}
            />
          );
        })}
        {blocks.map((block) => {
          const item = series.get(block.seriesId)!;
          const { period, index } = periods.get(block.periodId)!;
          return (
            <RiverBlock
              key={`${block.seriesId}:${block.periodId}`}
              block={block}
              series={item}
              title={blockName({
                series: item.name,
                period: period.name,
                cents: item.amounts[index],
              })}
              state={shapeState(lit, block.seriesId)}
              selected={block.periodId === selectedId}
              compact={compact}
              onTap={() => toggle(block.seriesId)}
            />
          );
        })}
      </svg>
      {columns.map((column, index) => {
        const { period } = periods.get(column.periodId)!;
        const { wide } = column;
        const need = headerNeed({ period, wide, compact });
        const slot = headerSlot({ columns, index, width, need });
        const selected = column.periodId === selectedId;
        return (
          <RiverPeriod
            key={column.periodId}
            header={periodHeader({ period, room: slot.width, wide, compact })}
            label={periodName({ period, selected })}
            selected={selected}
            x={slot.x}
            y={column.top - HEADER_GAP - HEADER_HEIGHT}
            width={slot.width}
            disabled={!selectableIds.includes(column.periodId)}
            onSelect={() => onSelectPeriod(column.periodId)}
          />
        );
      })}
    </div>
  );
};
