import { SwapFade } from '@/components/motions/swap-fade';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ICategoryStripTotalProps } from '@/types/routes-categories.type';
import { periodTotal } from './category.helpers';

export const CategoryStripTotal = ({
  label,
  value,
  flow,
  isLoading,
  periodId,
}: ICategoryStripTotalProps) => {
  const total = periodTotal(value, flow);

  return (
    <div>
      <p className="text-[13px] text-muted-foreground">{label}</p>
      {isLoading ? (
        <Skeleton className="h-8 w-24" />
      ) : (
        <SwapFade swapKey={periodId || ''}>
          <p
            className={cn(
              'text-2xl font-semibold whitespace-nowrap tabular-nums',
              total.isColored && flow === 'income' && 'text-income-strong',
              total.isColored && flow === 'expense' && 'text-expense-strong'
            )}
          >
            {total.text}
          </p>
        </SwapFade>
      )}
    </div>
  );
};
