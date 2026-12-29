import { Badge } from '@/components/ui/badge';
import { categoryStyle } from '@/lib/category-style';
import { transactionsHref } from '@/lib/search-params';
import { cn } from '@/lib/utils';
import type { ICategoryTileProps } from '@/types/routes-categories.type';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { CategoryChip } from './category-chip';
import { CategoryTileBody } from './category-tile-body';
import {
  CATEGORY_TAG_CLASS,
  CATEGORY_TILE_KIND,
  OWN_TAG,
  seeEntriesOfLabel,
} from './category.constant';
import { describeLoadingTile, describeTile } from './category.helpers';

export const CategoryTile = ({
  tile,
  isSelected,
  isLoading,
  periodId,
  onSelect,
}: ICategoryTileProps) => {
  const { color } = categoryStyle(tile.name);
  const isStill = !isLoading && tile.kind !== CATEGORY_TILE_KIND.unknown && tile.amount === 0;
  let spoken = describeTile(tile);
  if (isLoading) spoken = describeLoadingTile(tile);

  return (
    <li
      className={cn(
        'glass relative flex min-w-0 flex-col rounded-2xl border hover:border-(--category)',
        isStill && 'border-dashed',
        isSelected && 'outline-2 -outline-offset-2 outline-primary-strong outline-solid'
      )}
      style={{ '--category': color } as React.CSSProperties}
    >
      {/* Cobre o bloco: o link fica por cima, como irmão. */}
      <button
        type="button"
        data-category-tile={tile.id}
        aria-label={spoken}
        aria-pressed={isSelected}
        title={tile.name}
        onClick={() => onSelect(tile.id)}
        className="absolute inset-0 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
      />
      <div
        aria-hidden
        className={cn(
          'pointer-events-none relative flex min-h-0 flex-1 flex-col gap-1 overflow-hidden px-2.5 py-2 max-tablet:px-2',
          isStill && 'py-1.5 max-tablet:gap-0.5'
        )}
      >
        <div
          className={cn(
            'flex min-w-0 items-center gap-2 pr-6 max-tablet:flex-col max-tablet:items-start max-tablet:gap-1 max-tablet:pr-0',
            isStill && 'max-tablet:gap-0.5',
            tile.isOwn && 'tablet:gap-1 tablet:pr-5'
          )}
        >
          <CategoryChip name={tile.name} className="max-tablet:size-6" />
          <span
            className={cn(
              'truncate text-sm font-medium max-tablet:w-full max-tablet:text-[13px]',
              tile.isOwn && 'max-tablet:pr-8'
            )}
          >
            {tile.name}
          </span>
          {tile.isOwn && <Badge className={CATEGORY_TAG_CLASS}>{OWN_TAG}</Badge>}
        </div>
        <CategoryTileBody tile={tile} isLoading={isLoading} periodId={periodId} />
      </div>
      <Link
        href={transactionsHref({ category: tile.id })}
        aria-label={seeEntriesOfLabel(tile.name)}
        className="absolute top-2 right-1.5 flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid max-tablet:hidden"
      >
        <ArrowUpRight aria-hidden className="size-4" />
      </Link>
    </li>
  );
};
