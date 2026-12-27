import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { Account } from '@/api/generated/types/Account';
import type { Transfer } from '@/api/generated/types/Transfer';
import type { FlowBillPayment, FlowLevel, IFlowTransferPath } from '@/types/routes-accounts.type';
import type { KeyboardEvent } from 'react';
import { FN_UTILS_DATE } from '@/lib/date';
import { cardBillsHref } from '@/lib/search-params';
import {
  ACCOUNT_NODE_PREFIX,
  BILLS_LABEL,
  DAY_MONTH_PATTERN,
  EXPENSES_LABEL,
  INCOME_LABEL,
} from './money-flow.constant';
import { accountInfo, compareIds, sumAmounts } from './money-flow-parts.helpers';
import { PANEL_BESIDE_QUERY, PERIOD_SUMMARY_TITLE } from './accounts.constant';

export const dayMonth = (value: string): string =>
  FN_UTILS_DATE.formatInBusinessTZ(value, DAY_MONTH_PATTERN);

// O nome do nó no gráfico de Tudo, que é para onde o foco volta.
export const nodeIdOfParam = (param: string): string => {
  if (param === 'income' || param === 'expenses' || param === 'bills') return param;
  return `${ACCOUNT_NODE_PREFIX}${param}`;
};

// Abrir e voltar trocam o foco entre o nome e o "Voltar": com a tecla presa, cada repetição clicaria no
// outro, até o navegador recusar as entradas do histórico.
export const isHeldOnButton = ({ key, repeat, target }: KeyboardEvent): boolean => {
  if (!repeat || (key !== 'Enter' && key !== ' ')) return false;
  return (target as Element).closest('button, [role="button"]') !== null;
};

export const levelTitle = (flow: MoneyFlow, level: FlowLevel, accounts: Account[]): string => {
  if (level.kind === 'income') return INCOME_LABEL;
  if (level.kind === 'expenses') return EXPENSES_LABEL;
  if (level.kind === 'bills') return BILLS_LABEL;
  if (level.kind === 'all') return PERIOD_SUMMARY_TITLE;
  if (flow.accounts.some((account) => account.accountId === level.accountId)) {
    return accountInfo(flow, level.accountId).name;
  }
  // Conta sem movimento não vem no fluxo.
  const idle = accounts.find((account) => account.id === level.accountId);
  if (idle) return idle.name;
  return accountInfo(flow, level.accountId).name;
};

export const transferCount = (flow: MoneyFlow): number =>
  flow.transfers.reduce((total, { count }) => total + count, 0);

export const transfersOf = (
  transfers: Transfer[],
  path: IFlowTransferPath | undefined,
  bothDirections: boolean
): Transfer[] => {
  const isOnPath = ({ fromAccountId, toAccountId }: Transfer) => {
    if (!path) return true;
    if (fromAccountId === path.from && toAccountId === path.to) return true;
    return bothDirections && fromAccountId === path.to && toAccountId === path.from;
  };
  return transfers.filter(isOnPath).sort((a, b) => compareIds(b.date, a.date));
};

// Sem cartão, ou com cartão removido, não há tela de fatura para abrir.
export const billHref = (
  accounts: Account[],
  { cardId, dueDate }: FlowBillPayment
): string | null => {
  const card = accounts.find(
    (account) => account.id === cardId && account.type === 'credit_card' && account.isActive
  );
  if (!card) return null;
  if (!dueDate) return cardBillsHref({ card: card.id });
  return cardBillsHref({ card: card.id, due: FN_UTILS_DATE.businessDay(dueDate) });
};

export const grossSent = (flow: MoneyFlow, { from, to }: IFlowTransferPath): number =>
  sumAmounts(
    flow.transfers.filter((item) => item.fromAccountId === from && item.toAccountId === to)
  );

// Abaixo de lg o painel fica sob o gráfico, e o detalhe nasceria fora da tela.
export const revealPanel = (panel: HTMLElement | null, reducedMotion: boolean | null): void => {
  if (window.matchMedia(PANEL_BESIDE_QUERY).matches) return;
  let behavior: ScrollBehavior = 'smooth';
  if (reducedMotion) behavior = 'auto';
  panel?.scrollIntoView({ block: 'nearest', behavior });
};

// A data mais antiga entre as contas atrasadas é até onde o período está completo.
export const lateDataDay = (accounts: Account[], level: FlowLevel): string | null => {
  const late = accounts
    .filter((account) => account.type === 'checking' && account.isActive)
    .filter((account) => level.kind !== 'account' || account.id === level.accountId)
    .filter((account) => account.freshness === 'stale')
    .flatMap((account) => {
      if (!account.dataThrough) return [];
      return [account.dataThrough];
    })
    .sort(compareIds);
  if (late.length === 0) return null;
  return dayMonth(late[0]);
};
