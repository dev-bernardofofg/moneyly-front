'use client';

import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import {
  useDeleteCategoriesDeleteId,
  useGetCategories,
  useGetCategoriesHidden,
} from '@/api/generated/hooks/categories/categories';
import {
  getGetOverviewMoneyFlowQueryOptions,
  useGetOverviewInsights,
} from '@/api/generated/hooks/overview/overview';
import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { usePeriod } from '@/contexts/period-provider';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import type {
  ICategoryAccountRow,
  ICategoryTile,
  ICategoryView,
  IPeriodFlow,
} from '@/types/routes-categories.type';
import { keepPreviousData, useQueries, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { REMOVED_MESSAGE, hiddenMessage } from './category.constant';
import {
  buildCategoryTiles,
  categoryAccounts,
  hasNoAnswer,
  periodSummary,
} from './category.helpers';
import {
  focusTile,
  isGlobalCategory,
  isPanelWide,
  notPanelWide,
  onPanelWidthChange,
} from './category.utils';

export const useCategoryAction = (): ICategoryView => {
  const { selectedPeriodId, setSelectedPeriodId, periods } = usePeriod();
  const queryClient = useQueryClient();
  const [keptId, setKeptId] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const deletingIds = useRef(new Set<string>());
  const removedId = useRef<string | null>(null);
  const isWide = useSyncExternalStore(onPanelWidthChange, isPanelWide, notPanelWide);

  // Fecha de vez: sem isto a folha reabriria ao voltar para a tela estreita.
  useEffect(
    () =>
      onPanelWidthChange(() => {
        if (isPanelWide()) setSheetId(null);
      }),
    []
  );

  let askedPeriodId: string | undefined;
  if (selectedPeriodId) askedPeriodId = selectedPeriodId;
  const list = useGetCategories();
  const values = useGetOverviewInsights(
    { periodId: askedPeriodId },
    { query: { placeholderData: keepPreviousData } }
  );
  const hiddenList = useGetCategoriesHidden();

  const listError = hasNoAnswer(list);
  const valuesError = hasNoAnswer(values);
  const hiddenError = hasNoAnswer(hiddenList);
  let categories: Category[] = [];
  if (list.data) categories = list.data.data;
  let insights: FinancialInsights | null = null;
  if (values.data && !valuesError) insights = values.data.data;
  let history: FinancialInsights['history'] = [];
  if (insights) history = insights.history;

  const flowQueries = useQueries({
    queries: history.map(({ periodId }) => getGetOverviewMoneyFlowQueryOptions({ periodId })),
  });
  const flows: IPeriodFlow[] = history.map(({ periodId }, index) => {
    const { data } = flowQueries[index];
    if (!data) return { periodId, flow: null };
    return { periodId, flow: data.data };
  });
  const failedFlows = flowQueries.filter(hasNoAnswer);
  const incomeLoading = flowQueries.some((query) => !query.data && !hasNoAnswer(query));

  const tiles = buildCategoryTiles({ categories, insights, flows });
  let selected: ICategoryTile | null = null;
  if (tiles.length > 0) selected = tiles[0];
  const kept = tiles.find((tile) => tile.id === keptId);
  if (kept) selected = kept;

  let periodId: string | null = null;
  if (insights) periodId = insights.period.id;
  let accounts: ICategoryAccountRow[] = [];
  if (selected && periodId) {
    accounts = categoryAccounts({ categoryId: selected.id, periodId, flows });
  }
  const spentById = new Map<string, number>();
  if (insights) {
    insights.categories.forEach((row) => spentById.set(row.categoryId, row.amount));
  }
  let hidden: Category[] | null = null;
  if (hiddenList.data) hidden = hiddenList.data.data;
  let summary: ICategoryView['summary'] = null;
  if (insights) summary = periodSummary(insights);

  const { mutate } = useDeleteCategoriesDeleteId({
    mutation: {
      onSuccess: (_, { id }) => {
        let message = REMOVED_MESSAGE;
        const removed = categories.find((category) => category.id === id);
        if (removed && isGlobalCategory(removed)) message = hiddenMessage(removed.name);
        toast.success(message);
        removedId.current = id;
        // Só solta o que aponta para a removida: a pessoa pode já estar em outra.
        setSheetId((current) => {
          if (current === id) return null;
          return current;
        });
        setKeptId((current) => {
          if (current === id) return null;
          return current;
        });
        categoryDataQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      },
      onError: (error: CustomAxiosError) => toastError(getErrorMessage(error)),
      onSettled: (_, __, { id }) => deletingIds.current.delete(id),
    },
  });

  // Só depois que o bloco removido sai da grade: antes disso o foco cairia nele de novo.
  useEffect(() => {
    if (!removedId.current) return;
    if (tiles.some((tile) => tile.id === removedId.current)) return;
    removedId.current = null;
    if (selected) focusTile(selected.id);
  });

  const select = (id: string) => {
    setKeptId(id);
    if (!isPanelWide()) setSheetId(id);
  };

  const selectPeriod = (nextPeriodId: string) => {
    if (selected) setKeptId(selected.id);
    setSelectedPeriodId(nextPeriodId);
  };

  const remove = ({ id }: ICategoryTile) => {
    // Até a lista voltar o bloco removido continua na tela, com o botão ativo.
    if (deletingIds.current.has(id) || removedId.current === id) return;
    deletingIds.current.add(id);
    mutate({ id });
  };

  const retry = () => {
    if (listError) list.refetch();
    if (valuesError) values.refetch();
    if (hiddenError) hiddenList.refetch();
    failedFlows.forEach((query) => query.refetch());
  };

  return {
    tiles,
    hidden,
    summary,
    periodId,
    selected,
    accounts,
    selectableIds: periods.map((period) => period.id),
    valuesLoading: !insights && !valuesError,
    incomeLoading,
    hiddenError,
    spentById,
    select,
    selectPeriod,
    keep: setKeptId,
    remove,
    retry,
    isLoading: !list.data && !listError,
    isStale: values.isPlaceholderData && !valuesError,
    listError,
    valuesError,
    incomeError: failedFlows.length > 0,
    isWide,
    isSheetOpen: sheetId !== null && !isWide && selected !== null,
    closeSheet: () => setSheetId(null),
    focusSelected: () => {
      if (selected) focusTile(selected.id);
    },
  };
};
