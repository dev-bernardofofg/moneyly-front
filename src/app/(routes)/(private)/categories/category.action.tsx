'use client';

import {
  useGetCategories,
  useGetCategoriesHidden,
} from '@/api/generated/hooks/categories/categories';
import { useGetOverviewInsights } from '@/api/generated/hooks/overview/overview';
import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { usePeriod } from '@/contexts/period-provider';
import type { ICategoryAccountRow, ICategoryView } from '@/types/routes-categories.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { categoryIn, chosenItem } from '../insights/panel-comparison.helpers';
import { useCategoryFlows } from './category-flows.action';
import { useCategoryRemoval } from './category-remove.action';
import { periodSegments, undetailedOf } from './category-strip.helpers';
import { chooseTarget } from './category-view.helpers';
import { CATEGORY_TILE_KIND } from './category.constant';
import {
  buildCategoryTiles,
  categoryAccounts,
  hasNoAnswer,
  periodSummary,
  splitTiles,
} from './category.helpers';
import { focusTile, isPanelWide, notPanelWide, onPanelWidthChange } from './category.utils';

export const useCategoryAction = (): ICategoryView => {
  const { selectedPeriodId, setSelectedPeriodId, periods } = usePeriod();
  const [keptId, setKeptId] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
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
  const { flows, incomeLoading, incomeError, retryFlows } = useCategoryFlows(history);

  const tiles = buildCategoryTiles({ categories, insights, flows });
  const groups = splitTiles(tiles);
  let summary: ICategoryView['summary'] = null;
  let segments: ICategoryView['segments'] = [];
  let undetailed: ICategoryView['undetailed'] = null;
  let period: ICategoryView['period'] = null;
  let periodId: string | null = null;
  let hasIncomeSkeleton = false;
  const spentById = new Map<string, number>();
  if (insights) {
    summary = periodSummary(insights);
    segments = periodSegments({ insights, categories });
    undetailed = undetailedOf(insights);
    period = insights.period;
    periodId = period.id;
    // Entrada que só gastou tem cartão, mas não mostra o que entrou.
    const hasIncomeCard = groups.cards.some(
      (tile) => tile.kind === CATEGORY_TILE_KIND.income && tile.amount !== 0
    );
    hasIncomeSkeleton = incomeLoading && Boolean(insights.spending.income) && !hasIncomeCard;
    insights.categories.forEach((row) => spentById.set(row.categoryId, row.amount));
  }

  const selectedId = chooseTarget({ keptId, groups, hasUndetailed: undetailed !== null });
  const found = tiles.find((tile) => tile.id === selectedId);
  let selected: ICategoryView['selected'] = null;
  if (found) selected = found;
  let accounts: ICategoryAccountRow[] = [];
  let unposted = 0;
  if (selected && insights) {
    accounts = categoryAccounts({ categoryId: selected.id, periodId: insights.period.id, flows });
    const row = categoryIn(chosenItem(insights), selected.id);
    if (row) unposted = row.unposted;
  }
  let hidden: Category[] | null = null;
  if (hiddenList.data) hidden = hiddenList.data.data;

  const remove = useCategoryRemoval({
    categories,
    tiles,
    selectedId,
    onRemoved: (id) => {
      // Só solta o que aponta para a removida: a pessoa pode já estar em outra.
      setSheetId((current) => {
        if (current === id) return null;
        return current;
      });
      setKeptId((current) => {
        if (current === id) return null;
        return current;
      });
    },
  });

  const select = (id: string) => {
    setKeptId(id);
    if (!isPanelWide()) setSheetId(id);
  };

  const selectPeriod = (nextPeriodId: string) => {
    if (selectedId) setKeptId(selectedId);
    setSelectedPeriodId(nextPeriodId);
  };

  const retry = () => {
    if (listError) list.refetch();
    if (valuesError) values.refetch();
    if (hiddenError) hiddenList.refetch();
    retryFlows();
  };

  // Só a primeira carga troca a tela pelo esqueleto: ao tentar de novo, o painel fica e guarda o foco.
  const valuesLoading = !insights && !valuesError;
  const isFirstLoad = !list.data || (valuesLoading && values.errorUpdateCount === 0);

  return {
    groups,
    hidden,
    summary,
    segments,
    undetailed,
    period,
    periodId,
    selectedId,
    selected,
    accounts,
    unposted,
    selectableIds: periods.map((item) => item.id),
    valuesLoading,
    incomeLoading,
    hasIncomeSkeleton,
    hiddenError,
    spentById,
    select,
    selectPeriod,
    keep: setKeptId,
    remove,
    retry,
    isLoading: !listError && isFirstLoad,
    isStale: values.isPlaceholderData && !valuesError,
    listError,
    valuesError,
    incomeError,
    isWide,
    isSheetOpen: sheetId !== null && !isWide && selectedId !== null,
    closeSheet: () => setSheetId(null),
    focusSelected: () => {
      if (selectedId) focusTile(selectedId);
    },
  };
};
