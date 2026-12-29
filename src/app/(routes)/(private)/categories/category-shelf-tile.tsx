import { SwapFade } from '@/components/motions/swap-fade';
import { Skeleton } from '@/components/ui/skeleton';
import { categoryStyle } from '@/lib/category-style';
import { cn } from '@/lib/utils';
import type { ICategoryTileProps } from '@/types/routes-categories.type';
import { CategoryChip } from './category-chip';
import { CHOSEN_CLASS, COVER_BUTTON_CLASS } from './category.constant';
import { shelfNote } from './category-view.helpers';
import { describeLoadingTile, describeTile } from './category.helpers';

export const CategoryShelfTile = ({
  tile,
  isSelected,
  isLoading,
  periodId,
  onSelect,
}: ICategoryTileProps) => {
  const { id, name } = tile;
  const { color } = categoryStyle(name);
  let spoken = describeTile(tile);
  if (isLoading) spoken = describeLoadingTile(tile);

  return (
    <li
      data-category-item={id}
      className={cn(
        'glass relative min-w-0 rounded-[14px] border hover:border-(--category)',
        isSelected && CHOSEN_CLASS
      )}
      style={{ '--category': color } as React.CSSProperties}
    >
      <button
        type="button"
        data-category-tile={id}
        aria-label={spoken}
        aria-pressed={isSelected}
        title={name}
        onClick={() => onSelect(id)}
        className={COVER_BUTTON_CLASS}
      />
      <div aria-hidden className="pointer-events-none relative flex flex-col gap-0.5 p-2.5">
        <CategoryChip name={name} className="mb-1.5 size-8 rounded-[10px]" />
        <p className="truncate text-[13.5px] font-medium">{name}</p>
        {isLoading ? (
          <Skeleton className="h-3.5 w-14" />
        ) : (
          <SwapFade swapKey={periodId || ''}>
            <p className="truncate text-[11.5px] text-muted-foreground">{shelfNote(tile)}</p>
          </SwapFade>
        )}
      </div>
    </li>
  );
};
