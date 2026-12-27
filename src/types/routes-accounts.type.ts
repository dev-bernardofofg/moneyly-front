import type { Account } from '@/api/generated/types/Account';
import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';

export interface AccountPeriodSummaryProps {
  accountId: string;
  isCard: boolean;
}

export interface SavingsYieldNoteProps {
  account: Account;
}

export type FlowLevel =
  | { kind: 'all' }
  | { kind: 'income' }
  | { kind: 'expenses' }
  | { kind: 'bills' }
  | { kind: 'account'; accountId: string };

export type FlowTone = 'income' | 'account' | 'savings' | 'expense' | 'bill';

export type FlowDetail =
  | { kind: 'categories'; items: IFlowCategory[]; opens: 'income' | 'expenses' | null }
  | { kind: 'entries'; type: 'income' | 'expense'; categoryId: string; accountIds: string[] }
  | { kind: 'transfers'; from: string; to: string; bothWays: boolean }
  | { kind: 'bills'; payments: MoneyFlow['billPayments'] };

export type FlowStep = { action: 'push' } | { action: 'back'; steps: number } | { action: 'stay' };

export type FlowEntry = MoneyFlow['expenses'][number];
export type FlowBillPayment = MoneyFlow['billPayments'][number];

export interface IWithAmount {
  amount: number;
}

export interface IFlowCategory extends IWithAmount {
  categoryId: string;
  name: string;
}

export interface INetTransfer {
  from: string;
  to: string;
  amount: number;
}

export interface IFlowNode {
  id: string;
  column: number;
  name: string;
  tone: FlowTone;
  amount: number;
  showAmount: boolean;
  opens: FlowLevel | null;
}

export interface IFlowLink {
  id: string;
  from: string;
  to: string;
  amount: number;
  share: number; // fração do que sai da origem
  detail: FlowDetail;
}

export interface IFlowGraph {
  nodes: IFlowNode[];
  links: IFlowLink[];
}

export interface IFlowSelection {
  title: string;
  amount: number;
  share: number;
  detail: FlowDetail;
}

export interface IFlowTotals {
  income: number;
  outcome: number;
  alreadyThere: number;
}

export type FlowNodeSeed = Omit<IFlowNode, 'amount'>;

// Uma faixa antes de montar o grafo: os nós saem das pontas.
export interface IFlowDraft {
  from: FlowNodeSeed;
  to: FlowNodeSeed;
  amount: number;
  detail: FlowDetail;
}
