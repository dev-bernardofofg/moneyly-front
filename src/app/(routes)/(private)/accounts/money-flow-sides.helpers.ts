import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type {
  FlowBillPayment,
  FlowNodeSeed,
  IFlowDraft,
  IFlowGraph,
} from '@/types/routes-accounts.type';
import { FN_UTILS_DATE } from '@/lib/date';
import { ptBR } from 'date-fns/locale';
import {
  BILL_MONTH_PATTERN,
  BILL_NAME_SEPARATOR,
  BILL_NODE_PREFIX,
  BILL_PAYMENT_PATTERN,
  EXPENSE_CATEGORIES_SHOWN,
  INCOME_CATEGORY_PREFIX,
  KEY_SEPARATOR,
  LEFT_COLUMN,
  PARTIAL_BILL_KEY,
  SHARE_BILLS_PREFIX,
  SHARE_CATEGORY_PREFIX,
  SHARE_EXPENSES_PREFIX,
  RIGHT_COLUMN,
  UNKNOWN_CARD_KEY,
  UNKNOWN_CARD_LABEL,
} from './money-flow.constant';
import {
  accountSeed,
  assembleGraph,
  entriesDetail,
  expenseDrafts,
  groupBy,
  sortPayments,
  sumAmounts,
  topCategoryIds,
} from './money-flow-parts.helpers';

export const buildIncomeGraph = (flow: MoneyFlow): IFlowGraph => {
  const drafts: IFlowDraft[] = groupBy(
    flow.income,
    (entry) => `${entry.accountId}${KEY_SEPARATOR}${entry.categoryId}`
  ).map(([, entries]) => {
    const { accountId, categoryId, name } = entries[0];
    return {
      from: {
        id: `${INCOME_CATEGORY_PREFIX}${categoryId}`,
        column: LEFT_COLUMN,
        name,
        tone: 'income',
        showAmount: true,
        opens: null,
      },
      to: accountSeed(flow, accountId, RIGHT_COLUMN),
      amount: sumAmounts(entries),
      detail: entriesDetail('income', categoryId, accountId),
      shareOf: `${SHARE_CATEGORY_PREFIX} ${name}`,
    };
  });
  return assembleGraph(drafts);
};

export const buildExpensesGraph = (flow: MoneyFlow): IFlowGraph => {
  const shown = topCategoryIds(flow.expenses, EXPENSE_CATEGORIES_SHOWN);
  const drafts = groupBy(flow.expenses, (entry) => entry.accountId).flatMap(([accountId]) => {
    const origin = accountSeed(flow, accountId, LEFT_COLUMN);
    const shareOf = `${SHARE_EXPENSES_PREFIX} ${origin.name}`;
    return expenseDrafts(origin, accountId, flow.expenses, shown, RIGHT_COLUMN, shareOf);
  });
  return assembleGraph(drafts);
};

const billKey = ({ cardId, cardName, dueDate, date }: FlowBillPayment): string => {
  const paidOn = FN_UTILS_DATE.businessDay(date);
  if (!cardId || !cardName) return `${UNKNOWN_CARD_KEY}:${paidOn}`;
  // Sem vencimento o valor não fecha a fatura: somar numa identificada mostraria mais que ela.
  if (!dueDate) return `${cardId}:${PARTIAL_BILL_KEY}:${paidOn}`;
  return `${cardId}:${FN_UTILS_DATE.businessDay(dueDate)}`;
};

const billName = ([payment]: FlowBillPayment[]): string => {
  const { cardId, cardName, dueDate, date } = payment;
  const paidOn = FN_UTILS_DATE.formatInBusinessTZ(date, BILL_PAYMENT_PATTERN);
  if (!cardId || !cardName) return `${UNKNOWN_CARD_LABEL}${BILL_NAME_SEPARATOR}${paidOn}`;
  if (!dueDate) return `${cardName}${BILL_NAME_SEPARATOR}${paidOn}`;
  const month = FN_UTILS_DATE.formatInBusinessTZ(dueDate, BILL_MONTH_PATTERN, ptBR);
  return `${cardName}${BILL_NAME_SEPARATOR}${month}`;
};

const billSeed = (key: string, payments: FlowBillPayment[]): FlowNodeSeed => ({
  id: `${BILL_NODE_PREFIX}${key}`,
  column: RIGHT_COLUMN,
  name: billName(payments),
  tone: 'bill',
  showAmount: true,
  opens: null,
});

export const buildBillsGraph = (flow: MoneyFlow): IFlowGraph => {
  const drafts = groupBy(sortPayments(flow.billPayments), billKey).flatMap(([key, payments]) => {
    const target = billSeed(key, payments);
    return groupBy(payments, (payment) => payment.accountId).map(([accountId, own]): IFlowDraft => {
      const origin = accountSeed(flow, accountId, LEFT_COLUMN);
      return {
        from: origin,
        to: target,
        amount: sumAmounts(own),
        detail: { kind: 'bills', payments: own },
        shareOf: `${SHARE_BILLS_PREFIX} ${origin.name}`,
      };
    });
  });
  return assembleGraph(drafts);
};
