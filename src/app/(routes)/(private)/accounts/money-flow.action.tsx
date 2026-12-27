'use client';

import { useGetOverviewMoneyFlow } from '@/api/generated/hooks/overview/overview';
import { usePeriod } from '@/contexts/period-provider';
import { useAccounts } from '@/hooks/use-accounts';
import type { FlowLevel, IFlowPick, IMoneyFlowAction } from '@/types/routes-accounts.type';
import { keepPreviousData } from '@tanstack/react-query';
import { parseAsString, useQueryState } from 'nuqs';
import { useEffect, useRef, useState } from 'react';
import { MONEY_FLOW_PARAM } from './accounts.constant';
import { ALL_LEVEL } from './money-flow.constant';
import { buildFlowGraph, selectionOf } from './money-flow.helpers';
import { lateDataDay } from './money-flow-panel.helpers';
import { levelToParam, nextTrail, paramToLevel, stepTo } from './money-flow-trail.helpers';

const NOTHING_PICKED: IFlowPick = { id: null, isListingTransfers: false };

export const useMoneyFlowAction = (): IMoneyFlowAction => {
  const { selectedPeriodId, periods } = usePeriod();
  const { accounts, isLoading: accountsLoading } = useAccounts();
  let periodId: string | undefined;
  if (selectedPeriodId != null) periodId = selectedPeriodId;
  const query = useGetOverviewMoneyFlow(
    { periodId },
    { query: { enabled: selectedPeriodId != null, placeholderData: keepPreviousData } }
  );
  const [param, setParam] = useQueryState(MONEY_FLOW_PARAM, parseAsString);
  const [trail, setTrail] = useState<FlowLevel[]>([]);
  const [picked, setPicked] = useState(NOTHING_PICKED);
  const [hint, setHint] = useState<string | null>(null);
  const goingBack = useRef(false);

  // Pausado (offline) na troca de período, o que sobra é o período anterior: não vale como resposta.
  const unanswered = query.fetchStatus === 'paused' && (query.isPending || query.isPlaceholderData);
  let data = query.data?.data;
  if (unanswered) data = undefined;
  const isStale = query.isPlaceholderData === true;

  // A trilha entra nos ids: a conta removida sem movimento no período novo não perde o nível.
  const accountIds = accounts.map((account) => account.id);
  if (data) accountIds.push(...data.accounts.map((account) => account.accountId));
  for (const seen of trail) if (seen.kind === 'account') accountIds.push(seen.accountId);

  let flow = null;
  let level = ALL_LEVEL;
  if (data && !accountsLoading) {
    flow = data;
    level = paramToLevel(param, accountIds);
  }
  const levelKey = levelToParam(level);
  const graph = flow ? buildFlowGraph(flow, level) : null;
  const selection = graph ? selectionOf(graph, picked.id) : null;

  // Ajuste durante o render: o voltar do navegador troca o nível sem passar por nenhum handler.
  if (flow && !isStale) {
    const last = trail[trail.length - 1];
    if (!last || levelToParam(last) !== levelKey) {
      setTrail(nextTrail(trail, level));
      setPicked(NOTHING_PICKED);
      setHint(null);
    } else if (picked.id && !selection) {
      setPicked(NOTHING_PICKED);
      setHint(null);
    }
  }

  useEffect(() => {
    goingBack.current = false;
  }, [levelKey]);

  const select = (id: string | null) => setPicked({ id, isListingTransfers: false });

  const open = (next: FlowLevel) => {
    if (levelToParam(next) === levelKey) return select(null);
    const step = stepTo(trail, next);
    if (step.action === 'back') {
      // O history.go é assíncrono: um segundo toque antes dele sairia da tela.
      if (goingBack.current) return;
      goingBack.current = true;
      return window.history.go(-step.steps);
    }
    let history: 'push' | 'replace' = 'replace';
    if (step.action === 'push') history = 'push';
    setParam(levelToParam(next), { history });
  };

  const back = () => {
    if (level.kind === 'all') return;
    let previous = ALL_LEVEL;
    if (trail.length > 1) previous = trail[trail.length - 2];
    open(previous);
  };

  const isCurrentPeriod = periods.some(
    (period) => period.id === flow?.periodId && period.isCurrent
  );

  return {
    flow,
    graph,
    level,
    trail,
    selectedId: selection ? picked.id : null,
    selection,
    isListingTransfers: picked.isListingTransfers && level.kind === 'all',
    hint,
    lateDay: isCurrentPeriod ? lateDataDay(accounts, level) : null,
    isStale,
    hasError: query.isError || unanswered,
    open,
    back,
    select,
    listTransfers: () => setPicked({ id: null, isListingTransfers: true }),
    setHint,
    retry: () => query.refetch(),
  };
};
