import type { IFreeBalanceGaugeProps } from '@/types/components-cards.type';
import { GAUGE_STROKE_WIDTH, GAUGE_VIEW_BOX } from './free-balance-gauge.constant';
import { buildGaugeTicks } from './free-balance-gauge.helpers';

export const FreeBalanceGauge = ({ fill, label, children }: IFreeBalanceGaugeProps) => (
  <div className="@container relative w-full max-w-80">
    <svg viewBox={GAUGE_VIEW_BOX} role="img" aria-label={label} className="block h-auto w-full">
      {buildGaugeTicks(fill).map((tick) => (
        <line
          key={tick.index}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          strokeWidth={GAUGE_STROKE_WIDTH}
          strokeLinecap="round"
          data-filled={tick.filled}
          className={tick.filled ? 'stroke-primary-strong' : 'stroke-border'}
        />
      ))}
    </svg>
    {/* Fora do svg: filho de role="img" some para o leitor de tela. 55,5% é o centro do arco. */}
    {/* O valor fica preso ao centro e o resto cresce para baixo, onde o arco é aberto. */}
    <div className="absolute inset-x-0 top-[calc(55.5%-7cqw)] flex flex-col items-center gap-1">
      {children}
    </div>
  </div>
);
