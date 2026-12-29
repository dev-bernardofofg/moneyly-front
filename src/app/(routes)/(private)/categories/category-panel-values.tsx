import { DeltaPill } from '@/components/cards/delta-pill';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { SwapFade } from '@/components/motions/swap-fade';
import { Badge } from '@/components/ui/badge';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { DeltaFlow } from '@/types/components-cards.type';
import type { ICategoryPanelValuesProps } from '@/types/routes-categories.type';
import { FACT_SEPARATOR } from '../insights/insights.constant';
import {
  ALSO_EARNED_LABEL,
  ALSO_SPENT_LABEL,
  AVERAGE_LINE_LABEL,
  AVERAGE_PREFIX,
  CATEGORY_TILE_KIND,
  ON_AVERAGE_WORDS,
  STILL_IN_PERIOD_LABEL,
  UNAVAILABLE_AMOUNT,
} from './category.constant';

export const CategoryPanelValues = ({ tile, periodId }: ICategoryPanelValuesProps) => {
  const { kind, amount, average, deltaPct, otherAmount } = tile;
  let flow: DeltaFlow = 'expense';
  let otherLabel = ALSO_EARNED_LABEL;
  if (kind === CATEGORY_TILE_KIND.income) {
    flow = 'income';
    otherLabel = ALSO_SPENT_LABEL;
  }
  const isIn = flow === 'income' && amount !== null && amount > 0;

  let value = UNAVAILABLE_AMOUNT;
  if (amount !== null) value = FN_UTILS_NUMBERS.formatCurrency(amount);
  if (isIn) value = `+ ${value}`;

  let pill: React.ReactNode = null;
  if (deltaPct !== null && amount) {
    const described = describeFlowDelta(deltaPct, flow);
    if (described) pill = <DeltaPill pill={described} />;
    else if (average !== null) pill = <Badge variant="secondary">{ON_AVERAGE_WORDS}</Badge>;
  }

  const facts: string[] = [];
  if (amount === 0) facts.push(STILL_IN_PERIOD_LABEL);
  if (average !== null) {
    facts.push(`${AVERAGE_PREFIX} ${FN_UTILS_NUMBERS.formatCurrency(average)}`);
    facts.push(AVERAGE_LINE_LABEL);
  }

  return (
    <SwapFade swapKey={periodId || ''}>
      <div className="flex flex-wrap items-center gap-2">
        <p
          className={cn(
            'text-3xl leading-tight font-semibold tabular-nums',
            isIn && 'text-income-strong'
          )}
        >
          {value}
        </p>
        {pill}
      </div>
      {facts.length > 0 && (
        <p className="text-xs text-muted-foreground tabular-nums">{facts.join(FACT_SEPARATOR)}</p>
      )}
      {otherAmount > 0 && (
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {`${otherLabel} ${FN_UTILS_NUMBERS.formatCurrency(otherAmount)}`}
        </p>
      )}
    </SwapFade>
  );
};
