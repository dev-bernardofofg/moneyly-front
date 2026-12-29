'use client';

import { useGetOverviewInsightsPlaces } from '@/api/generated/hooks/overview/overview';
import { CategoryBlocks } from '@/components/cards/category-blocks';
import type { IRankedCategory } from '@/types/components-cards.type';
import type { ICategoryPlacesProps } from '@/types/routes-categories.type';
import { CATEGORY_TILE_KIND, EXPENSE_PLACES_TITLE, INCOME_PLACES_TITLE } from './category.constant';

export const CategoryPlaces = ({ tile, periodId, accounts }: ICategoryPlacesProps) => {
  const hasMovement = tile.amount !== null && tile.amount > 0;
  const isExpense = tile.kind === CATEGORY_TILE_KIND.expense;
  let askedPeriod = '';
  if (periodId) askedPeriod = periodId;
  const { data } = useGetOverviewInsightsPlaces(
    { periodId: askedPeriod, categoryId: tile.id },
    { query: { enabled: isExpense && hasMovement && Boolean(periodId) } }
  );

  let title = EXPENSE_PLACES_TITLE;
  let rows: IRankedCategory[] = [];
  if (isExpense && data) {
    rows = data.data.map(({ name, amount }) => ({ key: name, name, amount }));
  }
  if (tile.kind === CATEGORY_TILE_KIND.income) {
    title = INCOME_PLACES_TITLE;
    rows = accounts;
  }
  // Bloco sem área quebra a divisão do mapa.
  const ranking = rows.filter((row) => row.amount > 0);
  if (!hasMovement || ranking.length === 0) return null;

  return (
    // Na folha o mapa cresceria com a largura: fica do tamanho do painel.
    <div className="mx-auto w-full max-w-[264px] shrink-0">
      <h3 className="mb-1.5 text-xs text-muted-foreground">{title}</h3>
      <CategoryBlocks ranking={ranking} label={title} />
    </div>
  );
};
