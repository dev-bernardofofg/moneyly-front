import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import { RecentTransactionItem } from '@/api/generated';

export const TransactionItem = ({ amount, type, category, date }: RecentTransactionItem) => {
  const isIncome = type === 'income';

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-1 py-1.5 transition-colors hover:bg-muted/50">
      <div className="flex min-w-0 items-center gap-3">
        <div
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-muted text-sm font-semibold"
        >
          {category.charAt(0).toUpperCase()}
        </div>
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-[15px] font-medium text-foreground">{category}</p>
          <p className="text-[13px] text-muted-foreground">{date}</p>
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
