import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type {
  FlowNodeSeed,
  IFlowDraft,
  IFlowGraph,
  IFlowNode,
  INetTransfer,
} from '@/types/routes-accounts.type';
import {
  BILLS_NODE_ID,
  BILLS_NODE_RANK,
  DEFAULT_NODE_RANK,
  EXPENSES_LABEL,
  EXPENSES_NODE_RANK,
  EXPENSES_NODE_ID,
  FROM_SAVINGS_PREFIX,
  INCOME_LABEL,
  INCOME_NODE_ID,
  KEY_SEPARATOR,
  SHARE_OF_INCOME,
  SHARE_OUT_PREFIX,
  TO_SAVINGS_PREFIX,
} from './money-flow.constant';
import {
  accountInfo,
  accountSeed,
  assembleGraph,
  billsSeed,
  compareIds,
  groupBy,
  hasTransfer,
  rankCategories,
  sortPayments,
  sumAmounts,
} from './money-flow-parts.helpers';

const pairKey = (a: string, b: string): string => [a, b].sort(compareIds).join(KEY_SEPARATOR);

const netPairs = (transfers: MoneyFlow['transfers']): INetTransfer[] => {
  const pairs = new Map<string, INetTransfer>();
  for (const { fromAccountId, toAccountId, amount } of transfers) {
    const key = pairKey(fromAccountId, toAccountId);
    let pair = pairs.get(key);
    if (!pair) {
      pair = { from: fromAccountId, to: toAccountId, amount: 0 };
      pairs.set(key, pair);
    }
    if (pair.from === fromAccountId) pair.amount += amount;
    else pair.amount -= amount;
  }
  return [...pairs.values()].map(({ from, to, amount }) => {
    if (amount < 0) return { from: to, to: from, amount: -amount };
    return { from, to, amount };
  });
};

const compareEnds = (a: INetTransfer, b: INetTransfer): number =>
  compareIds(a.from, b.from) || compareIds(a.to, b.to);

// Procura em ordem de id: com círculos que dividem um par, a ordem de quebra muda os valores.
const findCircle = (pairs: INetTransfer[]): INetTransfer[] | null => {
  const sorted = [...pairs].sort(compareEnds);
  const done = new Set<string>();
  const path: INetTransfer[] = [];

  const visit = (accountId: string): INetTransfer[] | null => {
    if (done.has(accountId)) return null;
    const start = path.findIndex((pair) => pair.from === accountId);
    if (start >= 0) return path.slice(start);
    for (const pair of sorted.filter((item) => item.from === accountId)) {
      path.push(pair);
      const circle = visit(pair.to);
      if (circle) return circle;
      path.pop();
    }
    done.add(accountId);
    return null;
  };

  for (const { from } of sorted) {
    const circle = visit(from);
    if (circle) return circle;
  }
  return null;
};

export const netTransfers = (transfers: MoneyFlow['transfers']): INetTransfer[] => {
  let pairs = netPairs(transfers).filter((pair) => pair.amount > 0);
  let circle = findCircle(pairs);
  while (circle) {
    const smallest = Math.min(...circle.map((pair) => pair.amount));
    for (const pair of circle) pair.amount -= smallest;
    pairs = pairs.filter((pair) => pair.amount > 0);
    circle = findCircle(pairs);
  }
  return pairs.sort(compareEnds);
};

// Maior caminho desde "Entrou"; as transferências líquidas já não têm círculo.
const columnOf = (net: INetTransfer[], accountId: string): number => {
  const senders = net.filter((pair) => pair.to === accountId);
  return 1 + Math.max(0, ...senders.map((pair) => columnOf(net, pair.from)));
};

const isOnlyReceiver = (flow: MoneyFlow, net: INetTransfer[], accountId: string): boolean =>
  accountInfo(flow, accountId).isSavings && !net.some((pair) => pair.from === accountId);

const lastColumnOf = (flow: MoneyFlow, net: INetTransfer[]): number => {
  const ids = [...flow.income, ...flow.expenses, ...flow.billPayments].map(
    (item) => item.accountId
  );
  ids.push(...net.flatMap(({ from, to }) => [from, to]));
  const columns = ids.filter((id) => !isOnlyReceiver(flow, net, id)).map((id) => columnOf(net, id));
  return 1 + Math.max(0, ...columns);
};

const allAccountSeed = (flow: MoneyFlow, net: INetTransfer[], accountId: string): FlowNodeSeed => {
  const sends = net.some((pair) => pair.from === accountId);
  const receives = net.some((pair) => pair.to === accountId);
  const seed = accountSeed(flow, accountId, columnOf(net, accountId));
  seed.showAmount = false;
  seed.plainName = seed.name;
  if (seed.tone !== 'savings') return seed;
  // Caixinha numa ponta mostra o valor, como Faturas e Gastos; com ida e volta, ele seria líquido.
  seed.showAmount = sends !== receives;
  if (sends && !receives) seed.name = `${FROM_SAVINGS_PREFIX} ${seed.name}`;
  if (receives && !sends) {
    seed.name = `${TO_SAVINGS_PREFIX} ${seed.name}`;
    seed.column = lastColumnOf(flow, net);
  }
  return seed;
};

const incomeDrafts = (flow: MoneyFlow, net: INetTransfer[]): IFlowDraft[] => {
  const origin: FlowNodeSeed = {
    id: INCOME_NODE_ID,
    column: 0,
    name: INCOME_LABEL,
    tone: 'income',
    showAmount: true,
    opens: { kind: 'income' },
  };
  return groupBy(flow.income, (entry) => entry.accountId).map(([accountId, entries]) => ({
    from: origin,
    to: allAccountSeed(flow, net, accountId),
    amount: sumAmounts(entries),
    detail: { kind: 'categories', items: rankCategories(entries), opens: 'income' },
    shareOf: SHARE_OF_INCOME,
  }));
};

const sharedOut = (flow: MoneyFlow, accountId: string): string =>
  `${SHARE_OUT_PREFIX} ${accountInfo(flow, accountId).name}`;

const transferDrafts = (flow: MoneyFlow, net: INetTransfer[]): IFlowDraft[] =>
  net.map(({ from, to, amount }) => ({
    from: allAccountSeed(flow, net, from),
    to: allAccountSeed(flow, net, to),
    amount,
    detail: { kind: 'transfers', from, to, bothWays: hasTransfer(flow, to, from) },
    shareOf: sharedOut(flow, from),
  }));

const billDrafts = (flow: MoneyFlow, net: INetTransfer[]): IFlowDraft[] => {
  const column = lastColumnOf(flow, net);
  return groupBy(flow.billPayments, (payment) => payment.accountId).map(
    ([accountId, payments]) => ({
      from: allAccountSeed(flow, net, accountId),
      to: billsSeed(column),
      amount: sumAmounts(payments),
      detail: { kind: 'bills', payments: sortPayments(payments) },
      shareOf: sharedOut(flow, accountId),
    })
  );
};

const spendingDrafts = (flow: MoneyFlow, net: INetTransfer[]): IFlowDraft[] => {
  const target: FlowNodeSeed = {
    id: EXPENSES_NODE_ID,
    column: lastColumnOf(flow, net),
    name: EXPENSES_LABEL,
    tone: 'expense',
    showAmount: true,
    opens: { kind: 'expenses' },
  };
  return groupBy(flow.expenses, (entry) => entry.accountId).map(([accountId, entries]) => ({
    from: allAccountSeed(flow, net, accountId),
    to: target,
    amount: sumAmounts(entries),
    detail: { kind: 'categories', items: rankCategories(entries), opens: 'expenses' },
    shareOf: sharedOut(flow, accountId),
  }));
};

const allRank = ({ id }: IFlowNode): number => {
  if (id === BILLS_NODE_ID) return BILLS_NODE_RANK;
  if (id === EXPENSES_NODE_ID) return EXPENSES_NODE_RANK;
  return DEFAULT_NODE_RANK;
};

export const buildAllGraph = (flow: MoneyFlow): IFlowGraph => {
  const net = netTransfers(flow.transfers);
  const drafts = [
    ...incomeDrafts(flow, net),
    ...transferDrafts(flow, net),
    ...billDrafts(flow, net),
    ...spendingDrafts(flow, net),
  ];
  return assembleGraph(drafts, allRank);
};
