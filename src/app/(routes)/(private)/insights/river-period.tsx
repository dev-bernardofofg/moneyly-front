'use client';

import { cn } from '@/lib/utils';
import type { IRiverPeriodButtonProps } from '@/types/routes-insights.type';
import { HEADER_HEIGHT } from './insights.constant';

export const RiverPeriod = ({
  header,
  label,
  selected,
  x,
  y,
  width,
  onSelect,
}: IRiverPeriodButtonProps) => (
  <button
    type="button"
    aria-label={label}
    aria-pressed={selected}
    onClick={onSelect}
    className="hover:bg-muted/60 focus-visible:outline-ring absolute flex cursor-pointer flex-col items-center justify-end whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2"
    style={{ left: x, top: y, width, height: HEADER_HEIGHT }}
  >
    <span
      className={cn(
        'leading-[14px]',
        selected ? 'text-primary-strong font-bold' : 'text-muted-foreground'
      )}
      style={{ fontSize: header.name.size }}
    >
      {header.name.text}
    </span>
    {header.amount.map((line) => (
      <span
        key={line.text}
        className={cn(
          'font-bold leading-[15px] tabular-nums',
          selected ? 'text-foreground' : 'text-muted-foreground'
        )}
        style={{ fontSize: line.size }}
      >
        {line.text}
      </span>
    ))}
    {header.status.map((line) => (
      <span
        key={line.text}
        className="text-muted-foreground leading-[13px]"
        style={{ fontSize: line.size }}
      >
        {line.text}
      </span>
    ))}
  </button>
);
