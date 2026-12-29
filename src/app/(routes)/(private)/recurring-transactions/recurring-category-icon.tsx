import { categoryStyle } from '@/lib/category-style';
import type { IRecurringCategoryIconProps } from '@/types/routes-recurring-transactions.type';

export const RecurringCategoryIcon = ({ categoryName }: IRecurringCategoryIconProps) => {
  const { Icon, color } = categoryStyle(categoryName);
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-foreground/10">
      <Icon className="size-4" style={{ color }} aria-hidden />
    </span>
  );
};
