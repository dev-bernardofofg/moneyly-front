import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { RecentTransactionItem } from '@/api/generated';

export const TransactionItem = ({ amount, type, category, date }: RecentTransactionItem) => {
  const isIncome = type === 'income';

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            isIncome ? 'bg-income/10 text-income-strong' : 'bg-expense/10 text-expense-strong'
          )}
        >
          {isIncome ? <TrendingUp className="size-5" /> : <TrendingDown className="size-5" />}
        </div>
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-sm font-medium text-foreground">{category}</p>
          <p className="text-xs text-muted-foreground">{date}</p>
        </div>
      </div>
      <p
        className={cn(
          'shrink-0 text-sm font-semibold tabular-nums',
          isIncome ? 'text-income-strong' : 'text-expense-strong'
        )}
      >
        {isIncome ? '+' : '−'} {FN_UTILS_NUMBERS.formatCurrency(Math.abs(amount))}
      </p>
    </div>
  );
};
