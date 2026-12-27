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
  plainName: string;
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
  share: number;
  // As palavras depois do percentual: `share` é a fração exatamente disso.
  shareOf: string;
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
  shareOf: string;
  detail: FlowDetail;
}

export interface IFlowTotals {
  income: number;
  outcome: number;
  alreadyThere: number;
}

export type FlowNodeSeed = Omit<IFlowNode, 'amount' | 'plainName'> & { plainName?: string };

export interface IFlowDraft {
  from: FlowNodeSeed;
  to: FlowNodeSeed;
  amount: number;
  detail: FlowDetail;
  shareOf: string;
  // Por padrão o percentual é sobre o que sai da origem; na entrada de uma conta, sobre o destino.
  shareBy?: 'to';
}

export interface IFlowLayoutOptions {
  width: number;
  compact: boolean;
  labelsAside: boolean;
}

export type FlowLabelSide = 'above' | 'left' | 'right';
export type FlowLabelAnchor = 'start' | 'middle' | 'end';

export interface IFlowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IPlacedNode extends IFlowNode {
  x: number;
  y: number;
  height: number;
  slotY: number;
  slotHeight: number;
  labelSide: FlowLabelSide;
  labelAnchor: FlowLabelAnchor;
  labelWidth: number;
  hitX: number;
  hitWidth: number;
  hitAreas: IFlowRect[];
}

export interface IPlacedLink extends IFlowLink {
  path: string;
  centerPath: string;
  thickness: number;
}

export interface IFlowLayout {
  height: number;
  nodes: IPlacedNode[];
  links: IPlacedLink[];
}

export interface IFlowLabelBox {
  node: IPlacedNode;
  anchorX: number;
  top: number;
  bottom: number;
}

export interface IMoneyFlowChartProps {
  graph: IFlowGraph;
  level: FlowLevel;
  selectedId: string | null;
  onOpen: (level: FlowLevel) => void;
  onSelect: (id: string | null) => void;
  onHint: (text: string | null) => void;
}

export interface IMoneyFlowNodeProps {
  node: IPlacedNode;
  compact: boolean;
  selected: boolean;
  onOpen: (level: FlowLevel) => void;
  onSelect: (id: string | null) => void;
}

export interface IMoneyFlowLinkProps {
  link: IPlacedLink;
  from: IPlacedNode;
  to: IPlacedNode;
  // "ribbon" é o desenho e o alvo do mouse; "control" é o botão do teclado, acima dos nomes.
  layer: 'ribbon' | 'control';
  gradientId: string;
  selected: boolean;
  dimmed: boolean;
  onSelect: (id: string | null) => void;
  onHint: (text: string | null) => void;
  onFocusChange: (id: string | null) => void;
  onLeave: () => void;
}
