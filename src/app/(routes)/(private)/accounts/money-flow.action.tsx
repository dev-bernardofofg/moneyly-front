'use client';

import { useGetOverviewMoneyFlow } from '@/api/generated/hooks/overview/overview';
import { usePeriod } from '@/contexts/period-provider';
import { BACK_LOCK_MS } from '@/constants/panel.constant';
import { useAccounts } from '@/hooks/use-accounts';
import { onEntryChange } from '@/lib/history';
import type {
  FlowLevel,
  IFlowHint,
  IFlowPendingBack,
  IMoneyFlowAction,
} from '@/types/routes-accounts.type';
import { keepPreviousData } from '@tanstack/react-query';
import { parseAsString, useQueryState } from 'nuqs';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MONEY_FLOW_PARAM } from './accounts.constant';
import { ALL_LEVEL, NOTHING_PICKED } from './money-flow.constant';
import { buildFlowGraph, selectionOf } from './money-flow.helpers';
import { lateDataDay } from './money-flow-panel.helpers';
import {
  levelToParam,
  paramToLevel,
  parseTrail,
  shownTrail,
  stepTo,
} from './money-flow-trail.helpers';
import {
  keepTrail,
  noStoredTrail,
  pushTrail,
  replaceTrail,
  storedTrail,
} from './money-flow-trail.history';

export const useMoneyFlowAction = (): IMoneyFlowAction => {
  const { selectedPeriodId, periods } = usePeriod();
  const { accounts, isFetched: accountsFetched } = useAccounts();
  let periodId: string | undefined;
  if (selectedPeriodId != null) periodId = selectedPeriodId;
  const query = useGetOverviewMoneyFlow(
    { periodId },
    { query: { enabled: selectedPeriodId != null, placeholderData: keepPreviousData } }
  );
  // O nuqs só lê o endereço: quem escreve é o money-flow-trail.history.
  const [param] = useQueryState(MONEY_FLOW_PARAM, parseAsString);
  const stored = useSyncExternalStore(onEntryChange, storedTrail, noStoredTrail);
  const [picked, setPicked] = useState(NOTHING_PICKED);
  const [hint, setHint] = useState<IFlowHint | null>(null);
  const pendingBack = useRef<IFlowPendingBack | null>(null);

  // Pausado (offline) na troca de período, o que sobra é o período anterior: não vale como resposta.
  const unanswered = query.fetchStatus === 'paused' && (query.isPending || query.isPlaceholderData);
  let data = query.data?.data;
  if (unanswered) data = undefined;
  const isStale = query.isPlaceholderData === true;

  // Cartão não tem nível: o endereço dele cai em Tudo, como qualquer id desconhecido.
  const accountIds = accounts
    .filter((account) => account.type !== 'credit_card')
    .map((account) => account.id);
  if (data) accountIds.push(...data.accounts.map((account) => account.accountId));
  // A trilha entra nos ids: a conta removida sem movimento no período novo não perde o nível.
  for (const seen of parseTrail(stored, ALL_LEVEL)) {
    if (seen.kind === 'account') accountIds.push(seen.accountId);
  }

  let flow = null;
  let level = ALL_LEVEL;
  // Basta a primeira resposta, mesmo de erro: cada observador novo refaz a busca que falhou, e voltar
  // ao esqueleto remontaria o painel, num laço de pedidos.
  if (data && accountsFetched) {
    flow = data;
    level = paramToLevel(param, accountIds);
  }
  const levelKey = levelToParam(level);
  const graph = flow ? buildFlowGraph(flow, level) : null;
  const selection = graph ? selectionOf(graph, picked.id) : null;

  const [pickedLevel, setPickedLevel] = useState(levelKey);

  // Ajuste durante o render: o voltar do navegador troca o nível sem passar por nenhum handler.
  if (flow && pickedLevel !== levelKey) {
    setPickedLevel(levelKey);
    setPicked(NOTHING_PICKED);
    setHint(null);
  } else if (flow && !isStale) {
    if (picked.id && !selection) {
      setPicked(NOTHING_PICKED);
      setHint(null);
    } else if (hint && hint.flow !== flow) {
      // A dica é um texto pronto: com outro período na tela, diria o valor antigo.
      setHint(null);
    }
  }

  useEffect(() => keepTrail(parseTrail(stored, level)), [stored, level]);

  // Um ouvinte só, da montagem ao fim: registrado de novo a cada render, ele sairia da fila no meio do
  // popstate, porque o ouvinte de cima já provoca um render.
  useEffect(() => {
    const arrive = () => {
      const pending = pendingBack.current;
      if (!pending) return;
      window.clearTimeout(pending.timer);
      pendingBack.current = null;
      if (pending.restarts) replaceTrail([ALL_LEVEL]);
    };
    window.addEventListener('popstate', arrive);
    return () => window.removeEventListener('popstate', arrive);
  }, []);

  const select = (id: string | null) => {
    setPicked({ id, isListingTransfers: false });
    // Desmarcar mantém a dica da faixa que ainda está sob o foco; categoria e fatura não são ela.
    if (id && !graph?.links.some((link) => link.id === id)) setHint(null);
  };

  const dismiss = () => {
    select(null);
    setHint(null);
  };

  // Lido na hora do toque: a tela pode ainda não ter desenhado a entrada em que já estamos.
  const currentTrail = () => parseTrail(storedTrail(), level);

  const goBack = (steps: number, restarts: boolean) => {
    const giveUp = () => {
      pendingBack.current = null;
    };
    pendingBack.current = { timer: window.setTimeout(giveUp, BACK_LOCK_MS), restarts };
    window.history.go(-steps);
  };

  const open = (next: FlowLevel) => {
    // O history.go é assíncrono: um toque antes dele contaria da entrada errada.
    if (!flow || pendingBack.current) return;
    const trail = currentTrail();
    const step = stepTo(trail, next);
    if (step.action === 'stay') return dismiss();
    if (step.action === 'push') return pushTrail([...trail, next]);
    if (step.steps === 0) return replaceTrail([next]);
    goBack(step.steps, step.action === 'restart');
  };

  const back = () => {
    const trail = currentTrail();
    if (trail[trail.length - 1].kind === 'all') return;
    let previous = ALL_LEVEL;
    if (trail.length > 1) previous = trail[trail.length - 2];
    open(previous);
  };

  let shownHint: string | null = null;
  if (hint && hint.flow === flow) shownHint = hint.text;
  const showHint = (text: string | null) => {
    if (text === null || !flow) return setHint(null);
    setHint({ text, flow });
  };

  const isCurrentPeriod = periods.some(
    (period) => period.id === flow?.periodId && period.isCurrent
  );

  return {
    flow,
    graph,
    level,
    trail: shownTrail(parseTrail(stored, level), level),
    accounts,
    selectedId: selection ? picked.id : null,
    selection,
    isListingTransfers: picked.isListingTransfers && level.kind === 'all',
    hint: shownHint,
    lateDay: isCurrentPeriod ? lateDataDay(accounts, level) : null,
    isStale,
    hasError: query.isError || unanswered,
    open,
    back,
    select,
    dismiss,
    listTransfers: () => setPicked({ id: null, isListingTransfers: true }),
    setHint: showHint,
    retry: () => query.refetch(),
  };
};
