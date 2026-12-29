'use client';

import { PeriodNavigator } from '@/components/layout/period-navigator';
import { Skeleton } from '@/components/ui/skeleton';
import { usePeriods } from '@/hooks/use-periods';
import { cn } from '@/lib/utils';
import type { ICategoryPeriodProps } from '@/types/routes-categories.type';
import { CategoryPeriodTotal } from './category-period-total';
import { CATEGORY_PERIOD_CELL_CLASS, EARNED_LABEL, SPENT_LABEL } from './category.constant';
import { comparedLabel } from './category.helpers';

export const CategoryPeriod = ({ summary, isLoading }: ICategoryPeriodProps) => {
  const { periods, selectedPeriodId, onPeriodSelect, loading } = usePeriods();
  let spent: number | null = null;
  let earned: number | null = null;
  if (summary) {
    spent = summary.spent;
    earned = summary.earned;
  }

  return (
    <li
      className={cn(
        'flex min-w-0 flex-col justify-between gap-1 rounded-2xl border border-border bg-highlight p-2',
        CATEGORY_PERIOD_CELL_CLASS
      )}
    >
      <PeriodNavigator
        periods={periods}
        selectedPeriodId={selectedPeriodId || ''}
        onPeriodSelect={onPeriodSelect}
        loading={loading}
      />
      <div className="grid grid-cols-2 gap-2 px-1">
        <CategoryPeriodTotal
          label={SPENT_LABEL}
          value={spent}
          flow="expense"
          isLoading={isLoading}
        />
        <CategoryPeriodTotal
          label={EARNED_LABEL}
          value={earned}
          flow="income"
          isLoading={isLoading}
        />
      </div>
      {isLoading ? (
        <Skeleton className="mx-1 h-3.5 w-40" />
      ) : (
        <p className="truncate px-1 text-xs text-muted-foreground max-tablet:text-center">
          {comparedLabel(summary)}
        </p>
      )}
    </li>
  );
};
