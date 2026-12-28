import { categoryStyle } from '@/lib/category-style';
import { cn } from '@/lib/utils';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ITransactionMobileCardProps } from '@/types/routes-transactions.type';
import { NO_CATEGORY_LABEL } from './transaction.table.constant';
import { dayLabel, installmentLabel } from './transaction.table.helpers';

export const TransactionMobileCard = ({
  transaction,
  accountName,
  showDate,
}: ITransactionMobileCardProps) => {
  const isIncome = transaction.type === 'income';
  let category = NO_CATEGORY_LABEL;
  if (transaction.category) category = transaction.category.name;
  const { Icon, color } = categoryStyle(category);
  const details = [
    showDate && dayLabel(transaction.date),
    installmentLabel(transaction),
    transaction.recurringTransactionId && 'Recorrente',
  ].filter(Boolean);

  return (
    <div className="flex items-start gap-3">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-(--category)/15 text-(--category)"
        style={{ '--category': color } as React.CSSProperties}
      >
        <Icon aria-hidden className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words font-medium leading-snug">
          {transaction.displayTitle}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {category} · {accountName}
        </p>
        {details.length > 0 && (
          <p className="text-xs text-muted-foreground">{details.join(' · ')}</p>
        )}
        {transaction.description && (
          <p className="line-clamp-2 break-words text-xs text-muted-foreground">
            {transaction.description}
          </p>
        )}
        {transaction.tags.length > 0 && (
          <p className="truncate text-xs text-muted-foreground">
            {transaction.tags.map((tag) => `#${tag}`).join(' ')}
          </p>
        )}
      </div>
      <span
        className={cn(
          'shrink-0 text-[15px] font-semibold tabular-nums',
          isIncome && 'text-income-strong'
        )}
      >
        <span className="sr-only">{isIncome ? 'Entrada de ' : 'Saída de '}</span>
        {isIncome && '+ '}
        {FN_UTILS_NUMBERS.formatCurrency(transaction.amount)}
      </span>
    </div>
  );
};
