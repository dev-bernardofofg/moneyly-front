import { SwapFade } from '@/components/motions/swap-fade';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { categoryStyle } from '@/lib/category-style';
import { transactionsHref } from '@/lib/search-params';
import { cn } from '@/lib/utils';
import type { ICategoryTileProps } from '@/types/routes-categories.type';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { CategoryChart } from './category-chart';
import { CategoryChip } from './category-chip';
import { CategoryDeltaPill } from './category-delta-pill';
import {
  CARD_CHIP_CLASS,
  CARD_CLASS,
  CHOSEN_CLASS,
  COVER_BUTTON_CLASS,
  OWN_TAG,
  seeEntriesOfLabel,
} from './category.constant';
import {
  describeLoadingTile,
  describeTile,
  flowOf,
  movedOnlyOtherSide,
  otherSideLabel,
  tileAmountText,
  wholeMoney,
} from './category.helpers';

export const CategoryCard = ({
  tile,
  isSelected,
  isLoading,
  periodId,
  onSelect,
}: ICategoryTileProps) => {
  const { id, name, amount, deltaPct } = tile;
  const { color } = categoryStyle(name);
  const isIn = flowOf(tile.kind) === 'income' && amount !== null && amount > 0;
  const swapKey = periodId || '';
  const isOtherSide = movedOnlyOtherSide(tile);
  let valueText = tileAmountText(tile);
  if (isOtherSide) valueText = wholeMoney(tile.otherAmount);
  let spoken = describeTile(tile);
  if (isLoading) spoken = describeLoadingTile(tile);

  return (
    <li
      data-category-item={id}
      className={cn(CARD_CLASS, isSelected && CHOSEN_CLASS)}
      style={{ '--category': color } as React.CSSProperties}
    >
      {/* Cobre o cartão: o link fica por cima, como irmão. */}
      <button
        type="button"
        data-category-tile={id}
        aria-label={spoken}
        aria-pressed={isSelected}
        title={name}
        onClick={() => onSelect(id)}
        className={COVER_BUTTON_CLASS}
      />
      <div
        aria-hidden
        className="pointer-events-none relative flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden p-4 max-[1439px]:p-3.5 max-tablet:gap-1.5 max-tablet:p-3"
      >
        <div className="flex min-w-0 items-center gap-3 pr-7 max-[1439px]:gap-2.5 max-tablet:flex-col max-tablet:items-start max-tablet:gap-1.5 max-tablet:pr-0">
          <CategoryChip name={name} className={CARD_CHIP_CLASS} />
          <span className="flex max-w-full min-w-0 flex-wrap items-center gap-x-2 leading-tight">
            <span className="truncate text-[17px] font-semibold max-[1439px]:text-base max-tablet:text-[15px]">
              {name}
            </span>
            {tile.isOwn && <Badge className="shrink-0 px-2 py-0 text-[11px]">{OWN_TAG}</Badge>}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          {isLoading ? (
            <Skeleton className="h-8 w-28 max-w-full" />
          ) : (
            <SwapFade swapKey={swapKey}>
              {isOtherSide && (
                <span className="mr-2 text-xs text-muted-foreground">
                  {otherSideLabel(tile.kind)}
                </span>
              )}
              <span
                className={cn(
                  'text-[28px] font-semibold tracking-tight whitespace-nowrap tabular-nums max-[1439px]:text-2xl max-tablet:text-xl',
                  isIn && 'text-income-strong',
                  amount === null && 'text-muted-foreground'
                )}
              >
                {valueText}
              </span>
            </SwapFade>
          )}
          {/* Fora do SwapFade do valor: o translate dele prenderia o canto do celular. */}
          {!isLoading && deltaPct !== null && (
            <div className="max-tablet:absolute max-tablet:top-4 max-tablet:right-2.5">
              <SwapFade swapKey={swapKey}>
                <CategoryDeltaPill tile={tile} />
              </SwapFade>
            </div>
          )}
        </div>
        <CategoryChart tile={tile} />
      </div>
      <Link
        href={transactionsHref({ category: id })}
        aria-label={seeEntriesOfLabel(name)}
        className="absolute top-5 right-2.5 flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid max-[1439px]:top-4 max-tablet:hidden"
      >
        <ArrowUpRight aria-hidden className="size-4" />
      </Link>
    </li>
  );
};
