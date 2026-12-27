import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type {
  FlowBillPayment,
  FlowDetail,
  FlowEntry,
  FlowNodeSeed,
  IFlowCategory,
  IFlowDraft,
  IFlowGraph,
  IFlowLink,
  IFlowNode,
  IRemovableName,
  IWithAmount,
} from '@/types/routes-accounts.type';
import {
  ACCOUNT_NODE_PREFIX,
  BILLS_LABEL,
  BILLS_NODE_ID,
  DEFAULT_NODE_RANK,
  EXPENSE_CATEGORY_PREFIX,
  REMOVED_SUFFIX,
  REST_LABEL,
  REST_NODE_ID,
  REST_NODE_RANK,
  UNKNOWN_ACCOUNT_LABEL,
} from './money-flow.constant';

export const sumAmounts = (items: IWithAmount[]): number =>
  items.reduce((total, item) => total + item.amount, 0);

export const compareIds = (a: string, b: string): number => a.localeCompare(b);

export const groupBy = <T>(items: T[], keyOf: (item: T) => string): [string, T[]][] => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return [...groups].sort(([a], [b]) => compareIds(a, b));
};

export const rankCategories = (entries: IFlowCategory[]): IFlowCategory[] =>
  groupBy(entries, (entry) => entry.categoryId)
    .map(([categoryId, group]) => ({ categoryId, name: group[0].name, amount: sumAmounts(group) }))
    .sort((a, b) => b.amount - a.amount || compareIds(a.categoryId, b.categoryId));

export const sortPayments = (payments: FlowBillPayment[]): FlowBillPayment[] =>
  [...payments].sort(
    (a, b) =>
      compareIds(a.date, b.date) ||
      compareIds(a.accountId, b.accountId) ||
      a.amount - b.amount ||
      compareIds(String(a.cardId), String(b.cardId))
  );

export const accountInfo = (flow: MoneyFlow, accountId: string) => {
  const found = flow.accounts.find((account) => account.accountId === accountId);
  let name = UNKNOWN_ACCOUNT_LABEL;
  if (found) name = found.name;
  if (found && !found.isActive) name = `${found.name} ${REMOVED_SUFFIX}`;
  const isSavings = found?.type === 'savings';
  return { name, isSavings };
};

// Ao encurtar um nome, "(removida)" fica: sem ela nada diz que a conta não existe mais.
export const splitRemoved = (name: string): IRemovableName => {
  const ending = ` ${REMOVED_SUFFIX}`;
  if (!name.endsWith(ending)) return { base: name, isRemoved: false };
  return { base: name.slice(0, -ending.length), isRemoved: true };
};

export const accountSeed = (flow: MoneyFlow, accountId: string, column: number): FlowNodeSeed => {
  const { name, isSavings } = accountInfo(flow, accountId);
  const seed: FlowNodeSeed = {
    id: `${ACCOUNT_NODE_PREFIX}${accountId}`,
    column,
    name,
    tone: 'account',
    showAmount: true,
    opens: { kind: 'account', accountId },
  };
  if (isSavings) seed.tone = 'savings';
  return seed;
};

export const billsSeed = (column: number): FlowNodeSeed => ({
  id: BILLS_NODE_ID,
  column,
  name: BILLS_LABEL,
  tone: 'bill',
  showAmount: true,
  opens: { kind: 'bills' },
});

const categorySeed = (id: string, column: number, name: string): FlowNodeSeed => ({
  id,
  column,
  name,
  tone: 'expense',
  showAmount: true,
  opens: null,
});

export const entriesDetail = (
  type: 'income' | 'expense',
  categoryId: string,
  accountId: string
): FlowDetail => ({ kind: 'entries', type, categoryId, accountIds: [accountId] });

export const topCategoryIds = (entries: FlowEntry[], limit: number): Set<string> =>
  new Set(
    rankCategories(entries)
      .slice(0, limit)
      .map(({ categoryId }) => categoryId)
  );

export const expenseDrafts = (
  origin: FlowNodeSeed,
  accountId: string,
  entries: FlowEntry[],
  shown: Set<string>,
  column: number,
  shareOf: string
): IFlowDraft[] => {
  const categories = rankCategories(entries.filter((entry) => entry.accountId === accountId));
  const drafts: IFlowDraft[] = categories
    .filter(({ categoryId }) => shown.has(categoryId))
    .map(({ categoryId, name, amount }) => ({
      from: origin,
      to: categorySeed(`${EXPENSE_CATEGORY_PREFIX}${categoryId}`, column, name),
      amount,
      detail: entriesDetail('expense', categoryId, accountId),
      shareOf,
    }));
  const rest = categories.filter(({ categoryId }) => !shown.has(categoryId));
  drafts.push({
    from: origin,
    to: categorySeed(REST_NODE_ID, column, REST_LABEL),
    amount: sumAmounts(rest),
    detail: { kind: 'categories', items: rest, opens: null },
    shareOf,
  });
  return drafts;
};

export const isLevelAccount = (node: IFlowNode): boolean =>
  !node.opens && node.id.startsWith(ACCOUNT_NODE_PREFIX);

const restLast = ({ id }: IFlowNode): number => {
  if (id === REST_NODE_ID) return REST_NODE_RANK;
  return DEFAULT_NODE_RANK;
};

const toNode = (seed: FlowNodeSeed, links: IFlowLink[]): IFlowNode => {
  const incoming = sumAmounts(links.filter((link) => link.to === seed.id));
  const outgoing = sumAmounts(links.filter((link) => link.from === seed.id));
  let plainName = seed.name;
  if (seed.plainName) plainName = seed.plainName;
  return { ...seed, plainName, amount: Math.max(incoming, outgoing) };
};

// Faixa de valor zero não existe, e nó só nasce de uma faixa: por isso nenhum dos dois fica vazio.
export const assembleGraph = (
  drafts: IFlowDraft[],
  rankOf: (node: IFlowNode) => number = restLast
): IFlowGraph => {
  const used = drafts.filter((draft) => draft.amount > 0);
  const links = used
    .map(({ from, to, amount, detail, shareOf, shareBy }) => {
      let base = used.filter((draft) => draft.from.id === from.id);
      if (shareBy) base = used.filter((draft) => draft.to.id === to.id);
      const id = `${from.id}>${to.id}`;
      const share = amount / sumAmounts(base);
      return { id, from: from.id, to: to.id, amount, share, shareOf, detail };
    })
    .sort((a, b) => b.amount - a.amount || compareIds(a.id, b.id));
  const seeds = new Map(used.flatMap(({ from, to }) => [from, to]).map((seed) => [seed.id, seed]));
  const nodes = [...seeds.values()]
    .map((seed) => toNode(seed, links))
    .sort(
      (a, b) =>
        a.column - b.column ||
        rankOf(a) - rankOf(b) ||
        b.amount - a.amount ||
        compareIds(a.id, b.id)
    );
  return { nodes, links };
};
