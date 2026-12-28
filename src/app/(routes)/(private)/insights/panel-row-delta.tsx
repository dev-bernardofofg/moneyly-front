import { DELTA_ARROWS } from '@/components/cards/delta-pill.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IPanelRowDeltaProps } from '@/types/routes-insights.type';
import { isStableChange } from './panel.helpers';

export const PanelRowDelta = ({ change }: IPanelRowDeltaProps) => {
  const { amount, delta } = change;
  if (delta === null) {
    return (
      <span className="shrink-0 font-semibold tabular-nums">
        {FN_UTILS_NUMBERS.formatCurrency(amount)}
      </span>
    );
  }

  let arrow = null;
  if (delta > 0) arrow = DELTA_ARROWS.up;
  if (delta < 0) arrow = DELTA_ARROWS.down;
  const stable = isStableChange(change);

  return (
    <span
      className={cn(
        'shrink-0 font-semibold tabular-nums',
        !stable && delta > 0 && 'text-expense-strong',
        !stable && delta < 0 && 'text-income-strong'
      )}
    >
      {arrow && (
        <>
          <span aria-hidden>{arrow.symbol} </span>
          <span className="sr-only">{arrow.label} </span>
        </>
      )}
      {FN_UTILS_NUMBERS.formatCurrency(Math.abs(delta))}
    </span>
  );
};
