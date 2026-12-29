import { SwapFade } from '@/components/motions/swap-fade';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ICategoryPanelValuesProps } from '@/types/routes-categories.type';
import { FACT_SEPARATOR } from '../insights/insights.constant';
import { CategoryDeltaPill } from './category-delta-pill';
import { AVERAGE_PREFIX, STILL_IN_PERIOD_LABEL, UNAVAILABLE_AMOUNT } from './category.constant';
import { flowOf, movedOnlyOtherSide, otherSideLabel } from './category.helpers';

export const CategoryPanelValues = ({ tile, periodId }: ICategoryPanelValuesProps) => {
  const { kind, amount, average, otherAmount } = tile;
  const flow = flowOf(kind);
  const isIn = flow === 'income' && amount !== null && amount > 0;

  let value = UNAVAILABLE_AMOUNT;
  if (amount !== null) value = FN_UTILS_NUMBERS.formatCurrency(amount);
  if (isIn) value = `+ ${value}`;

  const facts: string[] = [];
  if (amount === 0 && !movedOnlyOtherSide(tile)) facts.push(STILL_IN_PERIOD_LABEL);
  if (average !== null) {
    facts.push(`${AVERAGE_PREFIX} ${FN_UTILS_NUMBERS.formatCurrency(average)}`);
  }

  return (
    <SwapFade swapKey={periodId || ''}>
      <div className="flex flex-wrap items-center gap-2">
        <p
          className={cn(
            'text-[32px] leading-tight font-semibold tabular-nums',
            isIn && 'text-income-strong'
          )}
        >
          {value}
        </p>
        <CategoryDeltaPill tile={tile} />
      </div>
      {facts.length > 0 && (
        <p className="text-xs text-muted-foreground tabular-nums">{facts.join(FACT_SEPARATOR)}</p>
      )}
      {otherAmount > 0 && (
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {`${otherSideLabel(kind)} ${FN_UTILS_NUMBERS.formatCurrency(otherAmount)}`}
        </p>
      )}
    </SwapFade>
  );
};
