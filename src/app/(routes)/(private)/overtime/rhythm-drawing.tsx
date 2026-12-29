import { cn } from '@/lib/utils';
import type { IRhythmDrawingProps } from '@/types/routes-overtime.type';
import { useId } from 'react';
import {
  CHART_AREA_OPACITY,
  CHART_BAR,
  CHART_END_LABEL,
  CHART_END_LABEL_ROOM,
  CHART_PADDING,
  CHART_POINT_RADIUS,
  LINE_DASH,
  MINUTES_PER_HOUR,
} from './overtime.constant';
import { formatHoursShort } from './overtime.helpers';
import { linePath } from './rhythm-chart.helpers';

export const RhythmDrawing = ({
  data,
  frame,
  size,
  selectedDay,
  cursorDay,
}: IRhythmDrawingProps) => {
  // O useId traz caracteres que quebram o url(#...).
  const gradientId = `rhythm-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { x, y, lastDay, current, previous, lineBottom, barBottom, days } = frame;
  const lastMinutes = current[lastDay - 1];
  const currentLine = linePath({ values: current, until: lastDay, x, y });
  const isNearEdge = x(lastDay) > size.width - CHART_PADDING.right - CHART_END_LABEL_ROOM;
  // Sem espaço à direita para o total ficar centrado no ponto, ele vai ao lado.
  let endX = x(lastDay);
  let endY = y(lastMinutes) - CHART_END_LABEL.lift;
  let endAnchor: 'middle' | 'start' = 'middle';
  if (isNearEdge) {
    endX += CHART_END_LABEL.shift;
    endY = y(lastMinutes) + CHART_END_LABEL.drop;
    endAnchor = 'start';
  }

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${size.width} ${size.height}`}
      className="absolute inset-0 size-full overflow-visible text-[11px]"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            stopColor="hsl(var(--primary-strong))"
            stopOpacity={CHART_AREA_OPACITY}
          />
          <stop offset="1" stopColor="hsl(var(--primary-strong))" stopOpacity={0} />
        </linearGradient>
      </defs>
      {frame.ticks.map((minutes) => (
        <g key={minutes}>
          <line
            x1={CHART_PADDING.left}
            x2={size.width - CHART_PADDING.right}
            y1={y(minutes)}
            y2={y(minutes)}
            className="stroke-border"
          />
          <text
            x={CHART_PADDING.left - 8}
            y={y(minutes) + 4}
            textAnchor="end"
            className="fill-muted-foreground"
          >
            {`${minutes / MINUTES_PER_HOUR}h`}
          </text>
        </g>
      ))}
      <line
        x1={CHART_PADDING.left}
        x2={size.width - CHART_PADDING.right}
        y1={barBottom}
        y2={barBottom}
        className="stroke-input"
      />
      {frame.bars.map((bar) => (
        <rect
          key={bar.id}
          x={bar.x}
          y={bar.y}
          width={bar.width}
          height={bar.height}
          rx={Math.min(4, bar.width / 2)}
          fillOpacity={bar.day === selectedDay ? 1 : CHART_BAR.opacity}
          strokeWidth={1.5}
          className={cn('fill-primary-strong', bar.day === selectedDay && 'stroke-foreground')}
        />
      ))}
      {frame.labelDays.map((day) => (
        <text
          key={day}
          x={x(day)}
          y={size.height - 2}
          textAnchor="middle"
          className="fill-muted-foreground"
        >
          {day}
        </text>
      ))}
      {frame.average && (
        <path
          data-line="average"
          d={linePath({ values: frame.average, until: days, x, y })}
          fill="none"
          strokeWidth={3}
          strokeDasharray={LINE_DASH.average}
          strokeLinecap="round"
          className="stroke-muted-foreground"
        />
      )}
      {previous && (
        <path
          data-line="previous"
          d={linePath({ values: previous, until: days, x, y })}
          fill="none"
          strokeWidth={1.5}
          strokeDasharray={LINE_DASH.previous}
          className="stroke-muted-foreground"
        />
      )}
      {data.records.length > 0 && (
        <>
          <path
            d={`${currentLine}L${x(lastDay)} ${lineBottom}L${x(1)} ${lineBottom}Z`}
            fill={`url(#${gradientId})`}
          />
          <path
            data-line="current"
            d={currentLine}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-primary-strong"
          />
          {lastDay < days && (
            <line
              x1={x(lastDay)}
              x2={x(lastDay)}
              y1={y(lastMinutes) + 8}
              y2={barBottom}
              strokeDasharray={LINE_DASH.guide}
              className="stroke-input"
            />
          )}
          <circle
            cx={x(lastDay)}
            cy={y(lastMinutes)}
            r={CHART_POINT_RADIUS}
            strokeWidth={2}
            className="fill-primary-strong stroke-card"
          />
          <text
            x={endX}
            y={endY}
            textAnchor={endAnchor}
            className="fill-foreground text-sm font-bold"
          >
            {formatHoursShort(lastMinutes)}
          </text>
        </>
      )}
      {cursorDay && (
        <line
          x1={x(cursorDay)}
          x2={x(cursorDay)}
          y1={CHART_PADDING.top}
          y2={barBottom}
          className="stroke-foreground/35"
        />
      )}
    </svg>
  );
};
