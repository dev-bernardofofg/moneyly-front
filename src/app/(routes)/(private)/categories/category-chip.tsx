import { categoryStyle } from '@/lib/category-style';
import { cn } from '@/lib/utils';
import type { ICategoryChipProps } from '@/types/routes-categories.type';

export const CategoryChip = ({ name, className }: ICategoryChipProps) => {
  const { Icon, color } = categoryStyle(name);

  return (
    <span
      aria-hidden
      className={cn(
        'flex size-[26px] shrink-0 items-center justify-center rounded-lg bg-(--category)/15 text-(--category) [&>svg]:size-[55%]',
        className
      )}
      style={{ '--category': color } as React.CSSProperties}
    >
      <Icon />
    </span>
  );
};
