'use client';

import { useGetOverviewInsights } from '@/api/generated/hooks/overview/overview';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { CATEGORY_PARAM } from '@/constants/insights.constant';
import { BACK_LOCK_MS } from '@/constants/panel.constant';
import { usePeriod } from '@/contexts/period-provider';
import { useIsBelowSm } from '@/hooks/use-mobile';
import { onEntryChange } from '@/lib/history';
import { insightsParams } from '@/lib/search-params';
import type { IInsightsAction, IInsightsView, IOpenCategory } from '@/types/routes-insights.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useQueryState } from 'nuqs';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MAX_COLUMNS, NARROW_COLUMNS } from './insights.constant';
import {
  addressCategory,
  isPushedEntry,
  keepPushedEntry,
  notPushed,
  pushCategory,
  replaceCategory,
} from './insights.history';
import { panelView } from './panel.helpers';
import { buildRiver } from './river.helpers';

// A categoria aberta mora na URL: abrir empilha uma entrada, e o "voltar" do celular fecha.
const useOpenCategory = (view: IInsightsView | null): IOpenCategory => {
  // O nuqs só lê o endereço: quem escreve é o insights.history.
  const [categoryId] = useQueryState(CATEGORY_PARAM, insightsParams.category);
  const pushed = useSyncExternalStore(onEntryChange, isPushedEntry, notPushed);
  const pendingBack = useRef<number | null>(null);

  useEffect(() => {
    if (pushed) keepPushedEntry();
  }, [pushed, categoryId]);

  useEffect(() => {
    const arrive = () => {
      if (pendingBack.current === null) return;
      window.clearTimeout(pendingBack.current);
      pendingBack.current = null;
    };
    window.addEventListener('popstate', arrive);
    return () => window.removeEventListener('popstate', arrive);
  }, []);

  const close = () => {
    if (!isPushedEntry()) return replaceCategory(null);
    const giveUp = () => {
      pendingBack.current = null;
    };
    pendingBack.current = window.setTimeout(giveUp, BACK_LOCK_MS);
    window.history.back();
  };

  // O que vale é o que o painel mostra, não o que o endereço pede.
  const isOpen = (id: string): boolean =>
    view !== null && panelView({ ...view, categoryId: id }).id !== null;

  const selectCategory = (next: string | null) => {
    // O history.back é assíncrono: um toque antes dele contaria da entrada errada.
    if (pendingBack.current !== null) return;
    const current = addressCategory();
    if (next === current) return;
    if (next === null) return close();
    if (current === null) return pushCategory(next);
    // Entrada empilhada já tem o resumo atrás: trocar basta.
    if (isPushedEntry() || isOpen(current)) return replaceCategory(next);
    // Chegou com um id que mostra o resumo: empilhar, para o voltar não sair da tela.
    replaceCategory(null);
    pushCategory(next);
  };

  return { categoryId, selectCategory };
};

export const useInsightsAction = (): IInsightsAction => {
  const { selectedPeriodId, setSelectedPeriodId, periods } = usePeriod();
  const isNarrow = useIsBelowSm();
  const [firstPeriodId, setFirstPeriodId] = useState<string | null>(null);
  const [kept, setKept] = useState<FinancialInsights | null>(null);

  let periodId: string | undefined;
  if (selectedPeriodId) periodId = selectedPeriodId;
  const query = useGetOverviewInsights(
    { periodId },
    { query: { placeholderData: keepPreviousData } }
  );

  // Quando o período novo falha, o TanStack solta o anterior: ele fica guardado aqui.
  let fresh: FinancialInsights | null = null;
  if (query.data) fresh = query.data.data;
  if (fresh && !query.isPlaceholderData && kept !== fresh) setKept(fresh);
  let insights = kept;
  if (fresh) insights = fresh;

  const isPaused = query.fetchStatus === 'paused' && (query.isPending || query.isPlaceholderData);
  const hasError = query.isError || isPaused;
  const isStale = !hasError && insights !== null && (!fresh || query.isPlaceholderData);

  let maxPeriods = MAX_COLUMNS;
  if (isNarrow) maxPeriods = NARROW_COLUMNS;
  let view: IInsightsView | null = null;
  if (insights) view = { insights, river: buildRiver({ insights, maxPeriods, firstPeriodId }) };
  const { categoryId, selectCategory } = useOpenCategory(view);
  const selectableIds = periods.map((period) => period.id);

  // Os links que saem da tela levam o período do app: tem que ser o que o painel mostra.
  let selectShownPeriod: (() => void) | null = null;
  if (insights) {
    const shownId = insights.period.id;
    const isSelected = !selectedPeriodId || shownId === selectedPeriodId;
    if (isSelected || selectableIds.includes(shownId)) {
      selectShownPeriod = () => setSelectedPeriodId(shownId);
    }
  }

  const selectPeriod = (nextPeriodId: string) => {
    if (!view) return;
    // Guarda onde a janela começa: tocar numa coluna não muda as colunas de lugar.
    setFirstPeriodId(view.river.periods[0].id);
    setSelectedPeriodId(nextPeriodId);
  };

  return {
    view,
    categoryId,
    selectableIds,
    isLoading: !view && !hasError,
    isStale,
    hasError,
    retry: () => query.refetch(),
    selectCategory,
    selectPeriod,
    selectShownPeriod,
  };
};
