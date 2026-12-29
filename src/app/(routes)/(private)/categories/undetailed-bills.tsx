'use client';

import { useGetOverviewCardBills } from '@/api/generated/hooks/overview/overview';
import { CategoryBlocks } from '@/components/cards/category-blocks';
import { Skeleton } from '@/components/ui/skeleton';
import { DEFAULT_CATEGORY_STYLE } from '@/constants/category-style.constant';
import { UNDETAILED_ID } from '@/constants/insights.constant';
import type { IRankedCategory } from '@/types/components-cards.type';
import type { IUndetailedCardsProps } from '@/types/routes-insights.type';
import { BILLS_LOADING_LABEL, UNDETAILED_NAME } from '../insights/insights.constant';
import { undetailedCards } from '../insights/panel-undetailed.helpers';
import { BILLS_BLOCKS_LABEL } from './category.constant';

export const UndetailedBills = ({ period, total }: IUndetailedCardsProps) => {
  const query = useGetOverviewCardBills({ periodId: period.id });
  const failed = query.isError || (query.fetchStatus === 'paused' && query.isPending);

  if (!query.data && !failed) {
    return <Skeleton className="min-h-60 flex-1" aria-label={BILLS_LOADING_LABEL} />;
  }

  let ranking: IRankedCategory[] = [];
  if (query.data) {
    const cards = undetailedCards(query.data.data.bills, { period, total });
    ranking = cards.map(({ accountId, name, amount }) => ({ key: accountId, name, amount }));
  }
  // Falhou ou as partes não fecham com o total: um bloco só, com tudo.
  if (ranking.length === 0) {
    ranking = [{ key: UNDETAILED_ID, name: UNDETAILED_NAME, amount: total }];
  }

  return (
    <div className="flex min-h-60 flex-1 flex-col">
      <CategoryBlocks
        ranking={ranking}
        label={BILLS_BLOCKS_LABEL}
        color={DEFAULT_CATEGORY_STYLE.color}
        isFluid
      />
    </div>
  );
};
