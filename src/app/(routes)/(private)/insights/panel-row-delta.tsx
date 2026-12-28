import { DELTA_ARROWS } from '@/components/cards/delta-pill.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IDeltaArrow, IPanelRowDeltaProps } from '@/types/routes-insights.type';
import { NORMAL_NOTE } from './insights.constant';
import { isStableChange } from './panel-comparison.helpers';

export const PanelRowDelta = ({ change }: IPanelRowDeltaProps) => {
  const { amount, delta } = change;
  if (delta === null) {
    return (
      <span className="shrink-0 font-semibold tabular-nums">
        {FN_UTILS_NUMBERS.formatCurrency(amount)}
      </span>
    );
  }

  if (isStableChange(change)) {
    return <span className="text-muted-foreground shrink-0">{NORMAL_NOTE}</span>;
  }

  let arrow: IDeltaArrow = DELTA_ARROWS.down;
  let tone = 'text-income-strong';
  if (delta > 0) {
    arrow = DELTA_ARROWS.up;
    tone = 'text-expense-strong';
  }

  return (
    <span className={cn('shrink-0 font-semibold tabular-nums', tone)}>
      <span aria-hidden>{arrow.symbol} </span>
      <span className="sr-only">{arrow.label} </span>
      {FN_UTILS_NUMBERS.formatCurrency(Math.abs(delta))}
    </span>
  );
};
