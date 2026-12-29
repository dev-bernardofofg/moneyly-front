import { DeltaPill } from '@/components/cards/delta-pill';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { SwapFade } from '@/components/motions/swap-fade';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { DeltaFlow } from '@/types/components-cards.type';
import type { ICategoryTileBodyProps } from '@/types/routes-categories.type';
import { CategoryBars } from './category-bars';
import {
  CATEGORY_PILL_CLASS,
  CATEGORY_TAG_CLASS,
  CATEGORY_TILE_KIND,
  NEVER_USED_LABEL,
  ON_AVERAGE_WORDS,
  OWN_TAG,
  STILL_AVERAGE_LABEL,
  STILL_LABEL,
} from './category.constant';
import { tileAmountText, wholeMoney } from './category.helpers';

export const CategoryTileBody = ({ tile, isLoading, periodId }: ICategoryTileBodyProps) => {
  const { kind, amount, average, deltaPct } = tile;
  let tag: React.ReactNode = null;
  if (tile.isOwn) {
    tag = <Badge className={CATEGORY_TAG_CLASS}>{OWN_TAG}</Badge>;
  }

  if (isLoading) {
    return (
      <>
        <div className="flex items-center gap-x-1">
          <Skeleton className="mr-auto h-5 w-20 max-w-full" />
          {tag}
        </div>
        <Skeleton className="min-h-3 flex-1" />
      </>
    );
  }

  if (kind === CATEGORY_TILE_KIND.unused) {
    return (
      <>
        <div className="relative flex min-h-6 flex-1 items-center justify-center">
          <span className="pb-1.5 text-[13px] font-medium text-muted-foreground max-tablet:text-xs">
            {NEVER_USED_LABEL}
          </span>
          <div className="absolute inset-x-0 bottom-0 flex h-2 gap-1">
            {tile.columns.map((column) => (
              <span key={column.periodId} className="flex-1 rounded-t-[3px] bg-muted" />
            ))}
          </div>
        </div>
        {tag}
      </>
    );
  }

  const isStill = amount === 0;
  const swapKey = periodId || '';
  let flow: DeltaFlow = 'expense';
  if (kind === CATEGORY_TILE_KIND.income) flow = 'income';
  let pill: React.ReactNode = null;
  if (deltaPct !== null && amount) {
    const described = describeFlowDelta(deltaPct, flow);
    if (described) pill = <DeltaPill pill={described} />;
    else if (average !== null) pill = <Badge variant="secondary">{ON_AVERAGE_WORDS}</Badge>;
  }

  let value = tileAmountText(tile);
  if (isStill) value = STILL_LABEL;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-1">
        <SwapFade swapKey={swapKey}>
          <span
            className={cn(
              'text-lg font-semibold whitespace-nowrap tabular-nums max-tablet:text-[15px]',
              flow === 'income' && Boolean(amount) && 'text-income-strong',
              (isStill || amount === null) && 'text-muted-foreground',
              isStill && 'text-sm font-medium max-tablet:text-[12.5px]'
            )}
          >
            {value}
          </span>
        </SwapFade>
        {tag}
        {/* Fora do SwapFade do valor: o translate dele prenderia o canto do celular. */}
        {pill && (
          <div className={CATEGORY_PILL_CLASS}>
            <SwapFade swapKey={swapKey}>{pill}</SwapFade>
          </div>
        )}
      </div>
      {isStill && average !== null && (
        <p className="truncate text-xs text-muted-foreground">
          {`${STILL_AVERAGE_LABEL} ${wholeMoney(average)}`}
        </p>
      )}
      {kind !== CATEGORY_TILE_KIND.unknown && <CategoryBars tile={tile} />}
    </>
  );
};
