import { BaseButton } from '@/components/clickable/base-button';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IFlowCategoriesProps } from '@/types/routes-accounts.type';
import { OPEN_EXPENSES_LABEL, OPEN_INCOME_LABEL } from './accounts.constant';

export const FlowCategories = ({ items, opens, onOpen }: IFlowCategoriesProps) => (
  <div className="flex flex-col gap-3">
    <ul className="max-h-72 divide-y overflow-y-auto">
      {items.map((item) => (
        <li key={item.categoryId} className="flex items-center gap-3 py-2 text-sm">
          <span className="min-w-0 flex-1 break-words">{item.name}</span>
          <span className="shrink-0 font-semibold tabular-nums">
            {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
          </span>
        </li>
      ))}
    </ul>
    {opens && (
      <BaseButton className="h-11 self-start md:h-10" onClick={() => onOpen({ kind: opens })}>
        {opens === 'income' ? OPEN_INCOME_LABEL : OPEN_EXPENSES_LABEL}
      </BaseButton>
    )}
  </div>
);
