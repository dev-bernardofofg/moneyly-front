'use client';

import { cn } from '@/lib/utils';
import type { IRiverBlockShapeProps } from '@/types/routes-insights.type';
import {
  ACCENT_WIDTH,
  BLOCK_RADIUS,
  BLOCK_TEXT_LEFT,
  BLOCK_TEXT_RIGHT,
  BLOCK_TEXT_SIZE,
  COMPACT_BLOCK_TEXT_LEFT,
  COMPACT_BLOCK_TEXT_SIZE,
  DASH_PATTERN,
  DASHED_FILL_OPACITY,
  FILL_OPACITY,
  FIRST_LINE_OFFSET,
  ONE_LINE_OFFSET,
  SECOND_LINE_OFFSET,
  SELECTED_FILL_OPACITY,
} from './insights.constant';

export const RiverBlock = ({
  block,
  series,
  title,
  state,
  selected,
  compact,
  onTap,
}: IRiverBlockShapeProps) => {
  const { x, y, width, height, label, value } = block;
  const middle = y + height / 2;
  let fillOpacity = FILL_OPACITY;
  if (selected) fillOpacity = SELECTED_FILL_OPACITY;
  if (series.dashed) fillOpacity = DASHED_FILL_OPACITY;
  let textSize = BLOCK_TEXT_SIZE;
  let textX = x + BLOCK_TEXT_LEFT;
  if (compact) {
    textSize = COMPACT_BLOCK_TEXT_SIZE;
    textX = x + COMPACT_BLOCK_TEXT_LEFT;
  }
  // No estreito o valor vai embaixo do nome; no largo, à direita.
  const stacked = compact && value !== null;
  let labelY = middle + ONE_LINE_OFFSET;
  if (stacked) labelY = middle + FIRST_LINE_OFFSET;
  let valueX = x + width - BLOCK_TEXT_RIGHT;
  let valueY = middle + ONE_LINE_OFFSET;
  if (stacked) {
    valueX = textX;
    valueY = middle + SECOND_LINE_OFFSET;
  }

  return (
    <g
      data-state={state}
      className={cn(
        'transition-opacity motion-reduce:transition-none',
        series.tappable && 'cursor-pointer',
        state === 'dimmed' && 'opacity-20'
      )}
      onClick={series.tappable ? onTap : undefined}
    >
      <title>{title}</title>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={Math.min(BLOCK_RADIUS, height / 2)}
        fill={series.color}
        fillOpacity={fillOpacity}
        className={cn(series.dashed && 'stroke-muted-foreground')}
        strokeDasharray={series.dashed ? DASH_PATTERN : undefined}
      />
      {!series.dashed && (
        <rect
          x={x}
          y={y}
          width={ACCENT_WIDTH}
          height={height}
          rx={Math.min(ACCENT_WIDTH, height) / 2}
          fill={series.color}
        />
      )}
      {label !== null && (
        <text x={textX} y={labelY} fontSize={textSize} className="fill-foreground">
          {label}
        </text>
      )}
      {value !== null && (
        <text
          x={valueX}
          y={valueY}
          textAnchor={stacked ? 'start' : 'end'}
          fontSize={textSize}
          fontWeight={700}
          className="fill-foreground tabular-nums"
        >
          {value}
        </text>
      )}
    </g>
  );
};
