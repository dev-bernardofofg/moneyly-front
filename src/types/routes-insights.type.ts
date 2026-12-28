import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { SubscriptionCandidate } from '@/api/generated/types/SubscriptionCandidate';
import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode, RefCallback, RefObject } from 'react';
import type { IDeltaPill } from './components-cards.type';

export interface IInsightsPanelProps {
  insights: FinancialInsights;
  river: IRiver;
  // Id de categoria, 'others' ou 'undetailed'; null mostra o resumo.
  categoryId: string | null;
  onSelect: (categoryId: string | null) => void;
  // Leva o período da tela para Transações; null quando o seletor não o lista.
  onOpenEntries: (() => void) | null;
}

export interface ISubscriptionRowProps {
  candidate: SubscriptionCandidate;
}

export type IHistoryItem = FinancialInsights['history'][number];
export type IHistoryCategory = IHistoryItem['categories'][number];

export interface IRiverCategory {
  id: string;
  name: string;
  total: number;
}

export interface IRiverSeries {
  id: string;
  name: string;
  color: string;
  // Um valor por período, na ordem das colunas.
  amounts: number[];
  categoryIds: string[];
}

export interface IRiverPeriod {
  id: string;
  name: string;
  total: number;
  isOpen: boolean;
  status: 'open' | 'partial' | 'late' | null;
  dataThrough: string | null;
}

export interface IRiver {
  periods: IRiverPeriod[];
  series: IRiverSeries[];
  undetailed: number[];
  upcoming: number[];
}

export interface IBuildRiverInput {
  insights: FinancialInsights;
  maxPeriods: number;
  firstPeriodId: string | null;
}

export interface IRiverDrawnSeries {
  id: string;
  name: string;
  color: string;
  amounts: number[];
  dashed: boolean;
  tappable: boolean;
}

export interface IRiverHeightInput {
  river: IRiver;
  compact: boolean;
}

export interface IRiverLit {
  river: IRiver;
  activeSeriesId: string | null;
}

export interface IRiverLayoutInput {
  river: IRiver;
  width: number;
  compact: boolean;
  selectedPeriodId: string;
}

export interface IRiverBlock {
  seriesId: string;
  periodId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string | null;
  value: string | null;
}

export interface IRiverRibbon {
  seriesId: string;
  fromPeriodId: string;
  toPeriodId: string;
  path: string;
}

export interface IRiverColumn {
  periodId: string;
  x: number;
  width: number;
  top: number;
  wide: boolean;
}

export interface IRiverLayout {
  height: number;
  columns: IRiverColumn[];
  blocks: IRiverBlock[];
  ribbons: IRiverRibbon[];
}

export interface IRiverHeaderSlotInput {
  columns: IRiverColumn[];
  index: number;
  width: number;
  // Largura que o texto mais completo pede.
  need: number;
}

export interface IRiverHeaderSlot {
  x: number;
  width: number;
}

export interface IRiverBlockTextInput {
  name: string;
  amount: number;
  width: number;
  height: number;
  compact: boolean;
}

export type IRiverBlockText = Pick<IRiverBlock, 'label' | 'value'>;

export interface IRiverHeaderInput {
  period: IRiverPeriod;
  room: number;
  wide: boolean;
  compact: boolean;
}

export interface IRiverLine {
  text: string;
  size: number;
}

export interface IRiverHeader {
  name: IRiverLine;
  amount: IRiverLine[];
  status: IRiverLine[];
}

export type IRiverHeaderNeedInput = Omit<IRiverHeaderInput, 'room'>;

export interface IRiverPeriodNameInput {
  period: IRiverPeriod;
  selected: boolean;
}

export interface IRiverChartProps {
  river: IRiver;
  activeSeriesId: string | null;
  selectedPeriodId: string;
  // Os períodos que o seletor lista: só neles o toque vale.
  selectableIds: string[];
  onSelectSeries: (seriesId: string | null) => void;
  onSelectPeriod: (periodId: string) => void;
}

export type IRiverLegendProps = Pick<
  IRiverChartProps,
  'river' | 'activeSeriesId' | 'selectedPeriodId' | 'onSelectSeries'
>;

export interface IRiverTableProps {
  history: IHistoryItem[];
}

export type RiverShapeState = 'idle' | 'lit' | 'dimmed';

export interface IRiverBlockShapeProps {
  block: IRiverBlock;
  series: IRiverDrawnSeries;
  title: string;
  state: RiverShapeState;
  selected: boolean;
  compact: boolean;
  onTap: () => void;
}

export interface IRiverRibbonShapeProps {
  path: string;
  color: string;
  title: string;
  state: RiverShapeState;
  onTap: () => void;
}

export interface IRiverPeriodButtonProps {
  header: IRiverHeader;
  label: string;
  selected: boolean;
  x: number;
  y: number;
  width: number;
  disabled: boolean;
  onSelect: () => void;
}

export interface IRiverBlockName {
  series: string;
  period: string;
  cents: number;
}

export interface IRiverRibbonName {
  series: string;
  from: string;
  to: string;
}

export interface IRiverLegendInput {
  river: IRiver;
  index: number;
  litId: string | null;
}

export interface IPanelInsightsInput {
  selected?: Partial<IHistoryItem>;
  spending?: Partial<FinancialInsights['spending']>;
  november?: IHistoryCategory[];
  october?: IHistoryCategory[];
}

export type ChangeKind = 'average' | 'samePoint' | 'none';

export interface ITotalChange {
  kind: ChangeKind;
  delta: number | null;
  pill: IDeltaPill | null;
  note: string;
}

export interface ICategoryChange {
  categoryId: string;
  name: string;
  color: string;
  amount: number;
  delta: number | null;
}

export interface IChangeRest {
  count: number;
  amount: number;
}

export interface IChangeList {
  rows: ICategoryChange[];
  // O que não coube na lista; não é tocável.
  rest: IChangeRest | null;
}

export interface IComparison {
  pill: IDeltaPill | null;
  note: string;
}

export interface IComparisonInput {
  deltaPct: number;
  reference: string;
}

export interface IPanelViewInput {
  insights: FinancialInsights;
  river: IRiver;
  categoryId: string | null;
}

export type IPanelView =
  { kind: 'summary'; id: null } | { kind: 'category' | 'others' | 'undetailed'; id: string };

export type IPanelAnnouncementInput = Pick<IPanelViewInput, 'insights' | 'river'> & {
  view: IPanelView;
};

export interface IPanelColumn {
  periodId: string;
  name: string;
  amount: number;
  text: string;
  // Para coluna estreita, onde o texto com casa decimal quebraria.
  roundedText: string;
  height: number;
  selected: boolean;
}

export interface ICategoryDetail extends IComparison {
  facts: string[];
  name: string;
  color: string;
  amount: number;
  unposted: number;
  count: number;
  columns: IPanelColumn[];
}

export interface IPanelRow {
  categoryId: string;
  name: string;
  color: string;
  amount: number;
}

export interface IPanelSummaryProps {
  insights: FinancialInsights;
  river: IRiver;
  onSelect: (categoryId: string) => void;
}

export interface IPanelRowDeltaProps {
  change: ICategoryChange;
}

export interface IPanelHeadingProps {
  title: string;
  color: string;
  dashed?: boolean;
  onBack: () => void;
}

export interface IPanelCategoryProps {
  insights: FinancialInsights;
  river: IRiver;
  categoryId: string;
  onBack: () => void;
  onRetry: () => void;
  onOpenEntries: IInsightsPanelProps['onOpenEntries'];
}

export interface ICategoryPlacesProps {
  periodId: string;
  categoryId: string;
  onRetry: () => void;
}

export interface IPanelOthersProps {
  insights: FinancialInsights;
  river: IRiver;
  onSelect: (categoryId: string) => void;
  onBack: () => void;
}

export interface IPanelUndetailedProps {
  insights: FinancialInsights;
  onBack: () => void;
}

export interface IUndetailedCardsProps {
  period: FinancialInsights['period'];
  total: number;
}

export interface IUndetailedCard {
  accountId: string;
  name: string;
  amount: number;
}

export interface IPanelFocusOrigin {
  element?: HTMLElement;
  rowId?: string;
}

export interface IPanelFocusTarget {
  viewKey: string;
  rowId?: string | null;
}

export interface IPanelFocus {
  panelRef: RefObject<HTMLElement | null>;
  contentRef: RefCallback<HTMLDivElement>;
  viewKey: string;
  keepFocus: () => void;
  openFromPanel: (categoryId: string) => void;
}

export interface IPanelScreenProps {
  insights: FinancialInsights;
  initial?: string | null;
}

export interface IDeltaArrow {
  symbol: string;
  label: string;
}

export interface IPanelDotProps {
  color: string;
  dashed?: boolean;
}

export interface IPanelRowButtonProps {
  rowId: string;
  name: string;
  color: string;
  dashed?: boolean;
  onSelect: (rowId: string) => void;
  children: ReactNode;
}

export interface IPanelLinkProps {
  href: string;
  onClick?: () => void;
  children: ReactNode;
}

export interface IInsightsView {
  insights: FinancialInsights;
  river: IRiver;
}

export interface IInsightsAction {
  view: IInsightsView | null;
  categoryId: string | null;
  selectableIds: string[];
  isLoading: boolean;
  isStale: boolean;
  hasError: boolean;
  retry: () => void;
  selectCategory: (categoryId: string | null) => void;
  selectPeriod: (periodId: string) => void;
  selectShownPeriod: IInsightsPanelProps['onOpenEntries'];
}

export interface IOpenCategory {
  categoryId: string | null;
  selectCategory: (categoryId: string | null) => void;
}

export type IRiverSectionProps = IInsightsView &
  Pick<
    IInsightsAction,
    'categoryId' | 'selectableIds' | 'selectCategory' | 'selectPeriod' | 'selectShownPeriod'
  >;

export type IInsightsTotalsProps = Pick<IInsightsView, 'insights'>;

export interface IInsightsTotal {
  label: string;
  amount: number;
  tone?: string;
}

export interface IWipedProps {
  queries: QueryClient;
}
