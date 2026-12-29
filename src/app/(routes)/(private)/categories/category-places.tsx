'use client';

import { useGetOverviewInsightsPlaces } from '@/api/generated/hooks/overview/overview';
import { CategoryBlocks } from '@/components/cards/category-blocks';
import { Skeleton } from '@/components/ui/skeleton';
import { categoryStyle } from '@/lib/category-style';
import type { IRankedCategory } from '@/types/components-cards.type';
import type { ICategoryPlacesProps } from '@/types/routes-categories.type';
import { CategoryColumns } from './category-columns';
import { placeRows } from './category-panel.helpers';
import { CATEGORY_TILE_KIND, EXPENSE_PLACES_TITLE, INCOME_PLACES_TITLE } from './category.constant';

// Blocos de "Onde foi" na altura que sobra; sem o que dividir, o gráfico de colunas.
export const CategoryPlaces = ({
  tile,
  periodId,
  accounts,
  unposted,
  selectableIds,
  onSelectPeriod,
}: ICategoryPlacesProps) => {
  const hasMovement = tile.amount !== null && tile.amount > 0;
  const isExpense = tile.kind === CATEGORY_TILE_KIND.expense;
  let askedPeriod = '';
  if (periodId) askedPeriod = periodId;
  const { data, isLoading } = useGetOverviewInsightsPlaces(
    { periodId: askedPeriod, categoryId: tile.id },
    { query: { enabled: isExpense && hasMovement && Boolean(periodId) } }
  );

  let title = EXPENSE_PLACES_TITLE;
  let ranking: IRankedCategory[] = [];
  if (isExpense && data) ranking = placeRows({ tile, places: data.data, unposted });
  if (tile.kind === CATEGORY_TILE_KIND.income) {
    title = INCOME_PLACES_TITLE;
    // Bloco sem área quebra a divisão do mapa.
    if (hasMovement) ranking = accounts.filter((row) => row.amount > 0);
  }

  if (isLoading) return <Skeleton aria-hidden className="min-h-60 flex-1" />;
  if (ranking.length === 0) {
    return (
      <CategoryColumns tile={tile} selectableIds={selectableIds} onSelectPeriod={onSelectPeriod} />
    );
  }

  return (
    <div className="flex min-h-60 flex-1 flex-col">
      <h3 className="mb-1.5 text-[13px] font-medium text-muted-foreground">{title}</h3>
      <CategoryBlocks
        ranking={ranking}
        label={title}
        color={categoryStyle(tile.name).color}
        isFluid
      />
    </div>
  );
};
