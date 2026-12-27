import { GAUGE_STROKE_WIDTH, GAUGE_VIEW_BOX } from '@/components/cards/free-balance-gauge.constant';
import { buildGaugeTicks } from '@/components/cards/free-balance-gauge.helpers';
import { cn } from '@/lib/utils';
import type { ICardGaugeProps } from '@/types/routes-accounts.type';
import { UNAVAILABLE_AMOUNT } from '../card-bills/card-bills.constant';

export const CardGauge = ({ usedPct }: ICardGaugeProps) => {
  let fill = 0;
  let text = UNAVAILABLE_AMOUNT;
  if (usedPct !== null) {
    fill = Math.min(Math.max(usedPct / 100, 0), 1);
    text = `${usedPct}%`;
  }

  return (
    <svg viewBox={GAUGE_VIEW_BOX} aria-hidden className="block h-auto w-20 shrink-0">
      {buildGaugeTicks(fill).map((tick) => (
        <line
          key={tick.index}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          strokeWidth={GAUGE_STROKE_WIDTH}
          strokeLinecap="round"
          className={cn(tick.filled ? 'stroke-primary-strong' : 'stroke-muted-foreground/30')}
        />
      ))}
      <text x="110" y="115" textAnchor="middle" className="fill-foreground text-[44px] font-bold">
        {text}
      </text>
    </svg>
  );
};
