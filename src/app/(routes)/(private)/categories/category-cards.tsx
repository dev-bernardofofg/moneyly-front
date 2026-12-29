import { Skeleton } from '@/components/ui/skeleton';
import { UNDETAILED_ID } from '@/constants/insights.constant';
import { cn } from '@/lib/utils';
import type { ICategoryCardsProps } from '@/types/routes-categories.type';
import { CategoryCard } from './category-card';
import { CARDS_LABEL, CARD_GRID_CLASS, MANY_CARDS, MANY_CARDS_CLASS } from './category.constant';
import { isTileLoading, rowsFor } from './category.helpers';
import { UndetailedCard } from './undetailed-card';

export const CategoryCards = ({
  cards,
  undetailed,
  selectedId,
  periodId,
  loading,
  hasIncomeSkeleton,
  onSelect,
}: ICategoryCardsProps) => {
  let count = cards.length;
  if (undetailed) count += 1;
  if (hasIncomeSkeleton) count += 1;
  const rows = {
    '--rows-2': rowsFor(count, 2),
    '--rows-3': rowsFor(count, 3),
    '--rows-4': rowsFor(count, 4),
    '--rows-5': rowsFor(count, 5),
  } as React.CSSProperties;

  return (
    <ul
      aria-label={CARDS_LABEL}
      className={cn(CARD_GRID_CLASS, count > MANY_CARDS && MANY_CARDS_CLASS)}
      style={rows}
    >
      {cards.map((tile) => (
        <CategoryCard
          key={tile.id}
          tile={tile}
          isSelected={tile.id === selectedId}
          isLoading={isTileLoading(tile, loading)}
          periodId={periodId}
          onSelect={onSelect}
        />
      ))}
      {hasIncomeSkeleton && (
        <li aria-hidden data-testid="income-card-skeleton" className="grid">
          <Skeleton className="rounded-[18px]" />
        </li>
      )}
      {undetailed && (
        <UndetailedCard
          undetailed={undetailed}
          periodId={periodId}
          isSelected={selectedId === UNDETAILED_ID}
          onSelect={onSelect}
        />
      )}
    </ul>
  );
};
