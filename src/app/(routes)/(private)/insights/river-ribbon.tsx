'use client';

import { cn } from '@/lib/utils';
import type { IRiverRibbonShapeProps } from '@/types/routes-insights.type';

export const RiverRibbon = ({ path, color, title, state, onTap }: IRiverRibbonShapeProps) => (
  <g data-state={state} className="cursor-pointer" onClick={onTap}>
    <title>{title}</title>
    <path
      d={path}
      fill={color}
      className={cn(
        'transition-opacity motion-reduce:transition-none',
        state === 'idle' && 'opacity-25',
        state === 'lit' && 'opacity-60',
        state === 'dimmed' && 'opacity-5'
      )}
    />
  </g>
);
