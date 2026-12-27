import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { FlowEntry, FlowNodeSeed, IFlowDraft, IFlowGraph } from '@/types/routes-accounts.type';
import {
  ACCOUNT_CATEGORIES_SHOWN,
  INCOME_CATEGORY_PREFIX,
  OWN_COLUMN,
  SHARE_INTO_PREFIX,
  SHARE_OUT_PREFIX,
  SOURCE_COLUMN,
  SOURCE_NODE_PREFIX,
  TARGET_COLUMN,
  TARGET_NODE_PREFIX,
} from './money-flow.constant';
import {
  accountSeed,
  assembleGraph,
  billsSeed,
  entriesDetail,
  expenseDrafts,
  groupBy,
  hasTransfer,
  rankCategories,
  sortPayments,
  sumAmounts,
  topCategoryIds,
} from './money-flow-parts.helpers';

export const accountMovements = (flow: MoneyFlow, accountId: string) => {
  const isOwn = (item: Pick<FlowEntry, 'accountId'>) => item.accountId === accountId;
  const transfers = flow.transfers.filter((item) => item.fromAccountId !== item.toAccountId);
  return {
    income: flow.income.filter(isOwn),
    expenses: flow.expenses.filter(isOwn),
    billPayments: flow.billPayments.filter(isOwn),
    received: transfers.filter((item) => item.toAccountId === accountId),
    sent: transfers.filter((item) => item.fromAccountId === accountId),
  };
};

const otherSeed = (
  flow: MoneyFlow,
  accountId: string,
  prefix: string,
  column: number
): FlowNodeSeed => {
  const seed = accountSeed(flow, accountId, column);
  seed.id = `${prefix}${accountId}`;
  return seed;
};

export const buildAccountGraph = (flow: MoneyFlow, accountId: string): IFlowGraph => {
  const own = accountSeed(flow, accountId, OWN_COLUMN);
  own.opens = null;
  own.showAmount = false;
  const { income, expenses, billPayments, received, sent } = accountMovements(flow, accountId);

  // À esquerda o percentual é do que entrou na conta; à direita, do que saiu dela.
  const into = `${SHARE_INTO_PREFIX} ${own.name}`;
  const out = `${SHARE_OUT_PREFIX} ${own.name}`;

  const fromCategories: IFlowDraft[] = rankCategories(income).map((category) => ({
    from: {
      id: `${INCOME_CATEGORY_PREFIX}${category.categoryId}`,
      column: SOURCE_COLUMN,
      name: category.name,
      tone: 'income',
      showAmount: true,
      opens: null,
    },
    to: own,
    amount: category.amount,
    detail: entriesDetail('income', category.categoryId, accountId),
    shareOf: into,
    shareBy: 'to',
  }));
  const fromAccounts: IFlowDraft[] = groupBy(received, (item) => item.fromAccountId).map(
    ([from, items]) => ({
      from: otherSeed(flow, from, SOURCE_NODE_PREFIX, SOURCE_COLUMN),
      to: own,
      amount: sumAmounts(items),
      detail: {
        kind: 'transfers',
        from,
        to: accountId,
        bothWays: hasTransfer(flow, accountId, from),
      },
      shareOf: into,
      shareBy: 'to',
    })
  );
  const toAccounts: IFlowDraft[] = groupBy(sent, (item) => item.toAccountId).map(([to, items]) => ({
    from: own,
    to: otherSeed(flow, to, TARGET_NODE_PREFIX, TARGET_COLUMN),
    amount: sumAmounts(items),
    detail: { kind: 'transfers', from: accountId, to, bothWays: hasTransfer(flow, to, accountId) },
    shareOf: out,
  }));
  const toBills: IFlowDraft = {
    from: own,
    to: billsSeed(TARGET_COLUMN),
    amount: sumAmounts(billPayments),
    detail: { kind: 'bills', payments: sortPayments(billPayments) },
    shareOf: out,
  };
  const shown = topCategoryIds(expenses, ACCOUNT_CATEGORIES_SHOWN);

  return assembleGraph([
    ...fromCategories,
    ...fromAccounts,
    ...toAccounts,
    toBills,
    ...expenseDrafts(own, accountId, expenses, shown, TARGET_COLUMN, out),
  ]);
};
