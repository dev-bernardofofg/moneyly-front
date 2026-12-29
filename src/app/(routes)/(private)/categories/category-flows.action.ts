'use client';

import { getGetOverviewMoneyFlowQueryOptions } from '@/api/generated/hooks/overview/overview';
import type { IHistoryItem } from '@/types/routes-insights.type';
import type { IPeriodFlow } from '@/types/routes-categories.type';
import { useQueries } from '@tanstack/react-query';
import { hasNoAnswer } from './category.helpers';

// As entradas de cada período do histórico.
export const useCategoryFlows = (history: IHistoryItem[]) => {
  const queries = useQueries({
    queries: history.map(({ periodId }) => getGetOverviewMoneyFlowQueryOptions({ periodId })),
  });
  const flows: IPeriodFlow[] = history.map(({ periodId }, index) => {
    const { data } = queries[index]!;
    if (!data) return { periodId, flow: null };
    return { periodId, flow: data.data };
  });
  const failed = queries.filter(hasNoAnswer);

  return {
    flows,
    incomeLoading: queries.some((query) => !query.data && !hasNoAnswer(query)),
    incomeError: failed.length > 0,
    retryFlows: () => failed.forEach((query) => query.refetch()),
  };
};
