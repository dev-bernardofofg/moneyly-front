'use client';

import { categoryStyle } from '@/lib/category-style';
import { cn } from '@/lib/utils';
import type { IRecurringSuggestionRowProps } from '@/types/routes-recurring-transactions.type';
import { useId } from 'react';
import { RecurringAmountField } from './recurring-amount-field';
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
  const { Icon, color } = categoryStyle(item.categoryName);

  return (
    // O valor fica fora do label: clicar nele edita, não marca.
    <li className="flex items-center gap-3 py-1.5">
      <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          checked={isSelected}
          disabled={disabled}
          aria-labelledby={nameId}
          aria-describedby={seenId}
          onChange={() => onToggle(item.id)}
        />
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-foreground/10">
          <Icon className="size-4" style={{ color }} aria-hidden />
        </span>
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
