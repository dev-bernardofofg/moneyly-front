import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type {
  FlowDetail,
  FlowLevel,
  IFlowGraph,
  IFlowLink,
  IFlowNode,
  IFlowSelection,
  IFlowTotals,
} from '@/types/routes-accounts.type';
import {
  ACCOUNT_NODE_PREFIX,
  BILL_NODE_PREFIX,
  INCOME_CATEGORY_PREFIX,
  MAX_PARTIAL_PERCENT,
  PATH_SEPARATOR,
  PERCENT,
  SHARE_INTO_PREFIX,
  SHARE_OF_BILL_COLUMN,
  SHARE_OF_EXPENSE_COLUMN,
  SHARE_OF_INCOME_COLUMN,
  SHARE_OUT_PREFIX,
  TINY_SHARE_LABEL,
} from './money-flow.constant';
import { accountMovements, buildAccountGraph } from './money-flow-account.helpers';
import { buildAllGraph } from './money-flow-all.helpers';
import {
  isLevelAccount,
  rankCategories,
  sortPayments,
  sumAmounts,
} from './money-flow-parts.helpers';
import { buildBillsGraph, buildExpensesGraph, buildIncomeGraph } from './money-flow-sides.helpers';

export { netTransfers } from './money-flow-all.helpers';

export const buildFlowGraph = (flow: MoneyFlow, level: FlowLevel): IFlowGraph => {
  if (level.kind === 'income') return buildIncomeGraph(flow);
  if (level.kind === 'expenses') return buildExpensesGraph(flow);
  if (level.kind === 'bills') return buildBillsGraph(flow);
  if (level.kind === 'account') return buildAccountGraph(flow, level.accountId);
  return buildAllGraph(flow);
};

const accountTotals = (flow: MoneyFlow, accountId: string): IFlowTotals => {
  const own = accountMovements(flow, accountId);
  const income = sumAmounts(own.income) + sumAmounts(own.received);
  const outcome = sumAmounts(own.expenses) + sumAmounts(own.billPayments) + sumAmounts(own.sent);
  return { income, outcome, alreadyThere: Math.max(0, outcome - income) };
};

export const flowTotals = (flow: MoneyFlow, level: FlowLevel): IFlowTotals => {
  if (level.kind === 'account') return accountTotals(flow, level.accountId);
  const totals: IFlowTotals = { income: 0, outcome: 0, alreadyThere: 0 };
  if (level.kind === 'all' || level.kind === 'income') totals.income = sumAmounts(flow.income);
  if (level.kind === 'all' || level.kind === 'expenses') {
    totals.outcome += sumAmounts(flow.expenses);
  }
  if (level.kind === 'all' || level.kind === 'bills') {
    totals.outcome += sumAmounts(flow.billPayments);
  }
  return totals;
};

const mergeDetails = (links: IFlowLink[]): FlowDetail => {
  const details = links.map((link) => link.detail);
  const [first] = details;
  if (first.kind === 'entries') {
    const accountIds = details.flatMap((detail) => {
      if (detail.kind !== 'entries') return [];
      return detail.accountIds;
    });
    return { kind: 'entries', type: first.type, categoryId: first.categoryId, accountIds };
  }
  if (first.kind === 'bills') {
    const payments = details.flatMap((detail) => {
      if (detail.kind !== 'bills') return [];
      return detail.payments;
    });
    return { kind: 'bills', payments: sortPayments(payments) };
  }
  if (first.kind === 'categories') {
    const items = details.flatMap((detail) => {
      if (detail.kind !== 'categories') return [];
      return detail.items;
    });
    return { kind: 'categories', items: rankCategories(items), opens: first.opens };
  }
  return first;
};

const linkSelection = (graph: IFlowGraph, link: IFlowLink): IFlowSelection => {
  const names = [link.from, link.to].map(
    (id) => graph.nodes.find((node) => node.id === id)?.plainName
  );
  const { amount, share, shareOf, detail } = link;
  return { title: names.join(PATH_SEPARATOR), amount, share, shareOf, detail };
};

// Um nome selecionado é uma fração da coluna dele.
const columnShareOf = (graph: IFlowGraph, { id, column }: IFlowNode): string => {
  const own = graph.nodes.find(isLevelAccount);
  if (own && column < own.column) return `${SHARE_INTO_PREFIX} ${own.plainName}`;
  if (own) return `${SHARE_OUT_PREFIX} ${own.plainName}`;
  if (id.startsWith(INCOME_CATEGORY_PREFIX)) return SHARE_OF_INCOME_COLUMN;
  if (id.startsWith(BILL_NODE_PREFIX)) return SHARE_OF_BILL_COLUMN;
  return SHARE_OF_EXPENSE_COLUMN;
};

const nodeSelection = (graph: IFlowGraph, id: string): IFlowSelection | null => {
  const node = graph.nodes.find((item) => item.id === id);
  // A conta do próprio nível não abre nada, mas também não é uma categoria para selecionar.
  if (!node || node.opens || node.id.startsWith(ACCOUNT_NODE_PREFIX)) return null;
  const links = graph.links.filter((link) => link.from === id || link.to === id);
  const column = graph.nodes.filter((item) => item.column === node.column);
  return {
    title: node.name,
    amount: node.amount,
    share: node.amount / sumAmounts(column),
    shareOf: columnShareOf(graph, node),
    detail: mergeDetails(links),
  };
};

export const selectionOf = (graph: IFlowGraph, id: string | null): IFlowSelection | null => {
  if (!id) return null;
  const link = graph.links.find((item) => item.id === id);
  if (link) return linkSelection(graph, link);
  return nodeSelection(graph, id);
};

export const formatShare = (share: number): string => {
  const percent = share * PERCENT;
  if (percent < 1) return TINY_SHARE_LABEL;
  let rounded = Math.round(percent);
  if (share < 1) rounded = Math.min(rounded, MAX_PARTIAL_PERCENT);
  return `${rounded}%`;
};
