import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ICategoryPeriodTotalProps } from '@/types/routes-categories.type';
import { periodTotal } from './category.helpers';

export const CategoryPeriodTotal = ({
  label,
  value,
  flow,
  isLoading,
}: ICategoryPeriodTotalProps) => {
  const total = periodTotal(value, flow);

  return (
    <div className="flex flex-wrap items-baseline gap-x-1.5 max-tablet:justify-center">
      <span className="text-xs text-muted-foreground">{label}</span>
      {isLoading ? (
        <Skeleton className="h-5 w-20" />
      ) : (
        <span
          className={cn(
            'text-[17px] font-semibold whitespace-nowrap tabular-nums',
            total.isColored && flow === 'income' && 'text-income-strong',
            total.isColored && flow === 'expense' && 'text-expense-strong'
          )}
        >
          {total.text}
        </span>
      )}
    </div>
  );
};
