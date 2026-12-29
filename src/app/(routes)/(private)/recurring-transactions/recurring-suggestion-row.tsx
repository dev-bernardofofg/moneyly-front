'use client';

import { cn } from '@/lib/utils';
import type { IRecurringSuggestionRowProps } from '@/types/routes-recurring-transactions.type';
import { useId } from 'react';
import { RecurringAmountField } from './recurring-amount-field';
import { RecurringCategoryIcon } from './recurring-category-icon';
import { describeWhen } from './recurring-commitment.helpers';
import { describeSeen } from './recurring-suggestions.helpers';

export const RecurringSuggestionRow = ({
  item,
  isSelected,
  disabled,
  onToggle,
  onAmountChange,
}: IRecurringSuggestionRowProps) => {
  const nameId = useId();
  const seenId = useId();

  return (
    // O valor fica fora do label: clicar nele edita, não marca.
    <li className="flex items-center gap-3 py-1.5">
      <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          checked={isSelected}
          disabled={disabled}
          aria-labelledby={nameId}
          aria-describedby={seenId}
          onChange={() => onToggle(item.id)}
        />
        <RecurringCategoryIcon categoryName={item.categoryName} />
        <span className="min-w-0">
          <span id={nameId} className="block truncate text-sm font-medium">
            {item.title}
          </span>
          <span
            id={seenId}
            className={cn(
              'block text-xs',
              item.source.isMissing ? 'text-foreground dark:text-warn' : 'text-muted-foreground'
            )}
          >
            {describeSeen(item.source)}
          </span>
        </span>
      </label>
      <div className="flex shrink-0 flex-col items-end">
        <RecurringAmountField
          title={item.title}
          amount={item.amount}
          type={item.type}
          disabled={disabled}
          onSave={(cents) => onAmountChange(item.id, cents)}
        />
        <span className="text-xs text-muted-foreground">{describeWhen(item).toLowerCase()}</span>
      </div>
    </li>
  );
};
