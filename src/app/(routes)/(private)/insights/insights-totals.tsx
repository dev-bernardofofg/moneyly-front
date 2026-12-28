import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IInsightsTotalsProps } from '@/types/routes-insights.type';
import { useId } from 'react';
import { TOTALS_TITLE } from './insights.constant';
import { totalsOf } from './insights-totals.helpers';

export const InsightsTotals = ({ insights }: IInsightsTotalsProps) => {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="sr-only">
        {TOTALS_TITLE}
      </h2>
      <dl className="tablet:gap-x-8 flex flex-wrap items-start gap-x-3 gap-y-2 px-1 md:gap-x-10">
        {totalsOf(insights).map(({ label, amount, tone }) => (
          <div key={label}>
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd
              className={cn(
                'tablet:text-lg text-base font-bold whitespace-nowrap tabular-nums md:text-xl',
                tone
              )}
            >
              {FN_UTILS_NUMBERS.formatCurrency(amount)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
