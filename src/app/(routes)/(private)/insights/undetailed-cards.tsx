'use client';

import { useGetOverviewCardBills } from '@/api/generated/hooks/overview/overview';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IUndetailedCardsProps } from '@/types/routes-insights.type';
import { BILLS_LOADING_LABEL } from './insights.constant';
import { undetailedCards } from './panel-undetailed.helpers';

export const UndetailedCards = ({ period, total }: IUndetailedCardsProps) => {
  const query = useGetOverviewCardBills({ periodId: period.id });

  if (!query.data) {
    const failed = query.isError || (query.fetchStatus === 'paused' && query.isPending);
    // Falhou: ficam o total e o check-in.
    if (failed) return null;
    return <Skeleton className="h-16 w-full" aria-label={BILLS_LOADING_LABEL} />;
  }
  const cards = undetailedCards(query.data.data.bills, { period, total });

  if (cards.length === 0) return null;

  return (
    <ul className="divide-y">
      {cards.map((card) => (
        <li key={card.accountId} className="flex items-center gap-3 py-2 text-sm">
          <span className="min-w-0 flex-1 truncate">{card.name}</span>
          <span className="shrink-0 font-semibold tabular-nums">
            {FN_UTILS_NUMBERS.formatCurrency(card.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
};
