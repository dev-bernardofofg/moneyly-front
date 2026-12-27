'use client';

import { useGetOverviewMoneyFlow } from '@/api/generated/hooks/overview/overview';
import { usePeriod } from '@/contexts/period-provider';
import { useAccounts } from '@/hooks/use-accounts';
import type { FlowLevel, IFlowHint, IMoneyFlowAction } from '@/types/routes-accounts.type';
import { keepPreviousData } from '@tanstack/react-query';
import { parseAsString, useQueryState } from 'nuqs';
import { useEffect, useRef, useState } from 'react';
import { MONEY_FLOW_PARAM } from './accounts.constant';
import { ALL_LEVEL, BACK_LOCK_MS, NOTHING_PICKED } from './money-flow.constant';
import { buildFlowGraph, selectionOf } from './money-flow.helpers';
import { lateDataDay } from './money-flow-panel.helpers';
import { recallTrail, rememberTrail } from './money-flow-trail.memory';
import {
  initialTrail,
  levelToParam,
  nextTrail,
  paramToLevel,
  stepTo,
} from './money-flow-trail.helpers';

export const useMoneyFlowAction = (): IMoneyFlowAction => {
  const { selectedPeriodId, periods } = usePeriod();
  const { accounts, isFetched: accountsFetched } = useAccounts();
  let periodId: string | undefined;
  if (selectedPeriodId != null) periodId = selectedPeriodId;
  const query = useGetOverviewMoneyFlow(
    { periodId },
    { query: { enabled: selectedPeriodId != null, placeholderData: keepPreviousData } }
  );
  const [param, setParam] = useQueryState(MONEY_FLOW_PARAM, parseAsString);
  const [trail, setTrail] = useState(() => initialTrail(recallTrail(), param));
  const [picked, setPicked] = useState(NOTHING_PICKED);
  const [hint, setHint] = useState<IFlowHint | null>(null);
  const backLock = useRef<number | null>(null);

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
  for (const seen of trail) if (seen.kind === 'account') accountIds.push(seen.accountId);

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
    } else if (hint && hint.flow !== flow) {
      // A dica é um texto pronto: com outro período na tela, diria o valor antigo.
      setHint(null);
    }
  }

  useEffect(() => {
    // Vazia é quem ainda não mostrou nada: não apaga a que estava guardada.
    if (trail.length > 0) rememberTrail(trail);
  }, [trail]);

  const unlockBack = () => {
    if (backLock.current !== null) window.clearTimeout(backLock.current);
    backLock.current = null;
  };

  useEffect(() => unlockBack, [levelKey]);

  useEffect(() => {
    window.addEventListener('popstate', unlockBack);
    return () => window.removeEventListener('popstate', unlockBack);
  });

  const select = (id: string | null) => {
    setPicked({ id, isListingTransfers: false });
    // Desmarcar mantém a dica da faixa que ainda está sob o foco; categoria e fatura não são ela.
    if (id && !graph?.links.some((link) => link.id === id)) setHint(null);
  };

  const dismiss = () => {
    select(null);
    setHint(null);
  };

  const open = (next: FlowLevel) => {
    // Sem fluxo não há trilha: empilhar agora faria o "Voltar" contar entradas que não existem.
    if (!flow) return;
    if (levelToParam(next) === levelKey) return dismiss();
    // Com outro período carregando o ajuste do render está parado, e a trilha pode estar atrasada.
    const known = nextTrail(trail, level);
    const step = stepTo(known, next);
    if (step.action === 'back') {
      // O history.go é assíncrono: um segundo toque antes dele sairia da tela.
      if (backLock.current !== null) return;
      backLock.current = window.setTimeout(unlockBack, BACK_LOCK_MS);
      return window.history.go(-step.steps);
    }
    if (step.action === 'stay') {
      setParam(levelToParam(next), { history: 'replace' });
      return;
    }
    setTrail([...known, next]);
    setParam(levelToParam(next), { history: 'push' });
  };

  const back = () => {
    if (level.kind === 'all') return;
    let previous = ALL_LEVEL;
    const known = nextTrail(trail, level);
    if (known.length > 1) previous = known[known.length - 2];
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
    trail,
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
