import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import { RecentTransactionItem } from '@/api/generated';

export const TransactionItem = ({ title, amount, type, category, date }: RecentTransactionItem) => {
  const isIncome = type === 'income';
  // A API manda dd/MM/yyyy; a lista é do período escolhido, então o ano não ajuda.
  const [day, month] = date.split('/');

  return (
    <li className="flex items-baseline gap-3 py-2 text-[15px]">
      <span className="w-12 shrink-0 text-sm tabular-nums text-muted-foreground">
        {day}/{month}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate" title={title}>
          {title}
        </p>
        <p className="truncate text-[13px] text-muted-foreground">{category}</p>
      </div>
      <span className={cn('shrink-0 font-medium tabular-nums', isIncome && 'text-income-strong')}>
        {isIncome && '+ '}
        {FN_UTILS_NUMBERS.formatCurrency(Math.abs(amount))}
      </span>
    </li>
  );
};
