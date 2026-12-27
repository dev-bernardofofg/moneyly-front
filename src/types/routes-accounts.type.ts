import type { Account } from '@/api/generated/types/Account';
import type { CardBills } from '@/api/generated/types/CardBills';
import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { RefObject } from 'react';

export interface ISavingsYieldNoteProps {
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
  | { kind: 'transfers'; from: string; to: string }
  | { kind: 'bills'; payments: MoneyFlow['billPayments'] };

export type FlowStep =
  | { action: 'push' }
  | { action: 'stay' }
  | { action: 'back'; steps: number }
  | { action: 'restart'; steps: number };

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
  // Tela de toque estreita (abaixo de lg): cada nome tem a altura de um dedo.
  touch: boolean;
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

export interface IMoneyFlowAction {
  // Só existe com o fluxo e o nível da URL resolvidos: antes disso é esqueleto ou erro.
  flow: MoneyFlow | null;
  graph: IFlowGraph | null;
  level: FlowLevel;
  trail: FlowLevel[];
  // Um observador só: cada um que monta refaz a busca que falhou.
  accounts: Account[];
  selectedId: string | null;
  selection: IFlowSelection | null;
  isListingTransfers: boolean;
  hint: string | null;
  lateDay: string | null;
  isStale: boolean;
  hasError: boolean;
  open: (level: FlowLevel) => void;
  back: () => void;
  select: (id: string | null) => void;
  // "fechar" e Esc: desfaz a escolha e apaga a dica.
  dismiss: () => void;
  listTransfers: () => void;
  setHint: (hint: string | null) => void;
  retry: () => void;
}

export interface IFlowHint {
  text: string;
  // O fluxo de onde a frase saiu.
  flow: MoneyFlow;
}

export interface IFlowPendingBack {
  timer: number;
  // Ao chegar na primeira entrada, ela vira "Tudo".
  restarts: boolean;
}

export interface IFlowPick {
  id: string | null;
  isListingTransfers: boolean;
}

export interface IMoneyFlowSectionProps {
  action: IMoneyFlowAction;
}

export interface IMoneyFlowPanelProps {
  action: IMoneyFlowAction;
  flow: MoneyFlow;
  graph: IFlowGraph;
  panelRef: RefObject<HTMLElement | null>;
}

export interface IRemovableName {
  base: string;
  isRemoved: boolean;
}

export interface IFlowCrumbNameProps {
  title: string;
}

export interface IFlowBreadcrumbProps {
  flow: MoneyFlow;
  level: FlowLevel;
  trail: FlowLevel[];
  accounts: Account[];
  backRef: RefObject<HTMLButtonElement | null>;
  onOpen: (level: FlowLevel) => void;
  onBack: () => void;
}

export interface IFlowSummaryProps {
  flow: MoneyFlow;
  graph: IFlowGraph;
  level: FlowLevel;
  accounts: Account[];
  onSelect: (id: string) => void;
  onListTransfers: () => void;
}

export interface IFlowPathsProps {
  graph: IFlowGraph;
  onSelect: (id: string) => void;
}

export interface IFlowCategoriesProps {
  items: IFlowCategory[];
  opens: 'income' | 'expenses' | null;
  onOpen: (level: FlowLevel) => void;
}

export interface IFlowEntriesProps {
  flow: MoneyFlow;
  type: 'income' | 'expense';
  categoryId: string;
  accountIds: string[];
}

export interface IFlowTransferPath {
  from: string;
  to: string;
}

export interface IFlowTransfersProps {
  flow: MoneyFlow;
  // Sem caminho, são todas as do período.
  path?: IFlowTransferPath;
  bothDirections: boolean;
  onRemoved: (transferId: string) => void;
}

export interface IFlowBillsProps {
  payments: FlowBillPayment[];
  accounts: Account[];
}

export interface IAccountBadge {
  text: string;
  late: boolean;
}

export interface IAccountTotals {
  // null: nenhuma conta desse tipo tem saldo informado.
  checking: number | null;
  isPartial: boolean;
  saved: number | null;
}

export interface ITotalEntry {
  label: string;
  amount?: number;
  note?: string;
  isLoading?: boolean;
}

export interface IAccountTotalsProps {
  totals: IAccountTotals;
  showOwed: boolean;
  owed: number | undefined;
  owedLoading: boolean;
}

export interface IAccountActionsProps {
  account: Account;
  isRemoving: boolean;
  onRemove: (accountId: string) => void;
}

export interface IAccountTileProps extends IAccountActionsProps {
  isOpen: boolean;
  disabled: boolean;
  onOpen: (accountId: string) => void;
}

export interface IAccountTilesProps {
  accounts: Account[];
  openId: string | null;
  disabled: boolean;
  isRemoving: boolean;
  onOpen: (accountId: string) => void;
  onRemove: (accountId: string) => void;
}

export interface ICardGaugeProps {
  // null: sem a fatura não há uso para mostrar.
  usedPct: number | null;
}

export interface ICardTileProps {
  card: Account;
  bill: CardBills['bills'][number] | undefined;
  isLoading: boolean;
  isRemoving: boolean;
  onRemove: (accountId: string) => void;
}

export interface ICardTilesSectionProps {
  cards: Account[];
  bills: CardBills['bills'] | undefined;
  isLoading: boolean;
  isRemoving: boolean;
  onRemove: (accountId: string) => void;
}
