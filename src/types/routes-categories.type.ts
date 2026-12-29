import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { InsightPlaces } from '@/api/generated/types/InsightPlaces';
import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { DeltaFlow } from '@/types/components-cards.type';
import type { IHistoryItem } from '@/types/routes-insights.type';

export type CategoryTileKind = 'expense' | 'income' | 'unused' | 'unknown';

export interface ICategoryColumn {
  periodId: string;
  month: string;
  amount: number | null;
  isSelected: boolean;
}

export interface ICategoryTile {
  id: string;
  name: string;
  isOwn: boolean;
  kind: CategoryTileKind;
  // Do período escolhido; null = não carregou.
  amount: number | null;
  otherAmount: number;
  average: number | null;
  deltaPct: number | null;
  columns: ICategoryColumn[];
}

export interface ICategoryGroups {
  // O que se moveu no período.
  cards: ICategoryTile[];
  shelf: ICategoryTile[];
}

export type CategorySegmentKind = 'category' | 'hidden' | 'undetailed';

export interface ICategorySegment {
  // Id da categoria, 'hidden' ou 'undetailed'.
  id: string;
  name: string;
  amount: number;
  kind: CategorySegmentKind;
  // Inteiro, sobre a soma dos segmentos; arredondado, pode não fechar 100.
  sharePct: number;
}

export type ICategorySegmentRow = Omit<ICategorySegment, 'sharePct'>;

export interface IPeriodSegmentsInput {
  insights: FinancialInsights;
  categories: Category[];
}

// Fatura informada sem as compras: os dois percentuais são sobre a fatura inteira e somam 100.
export interface IUndetailed {
  amount: number;
  missingPct: number;
  postedPct: number;
}

export type ICategoryPlace = InsightPlaces[number];

export interface IPlaceRowsInput {
  tile: ICategoryTile;
  places: ICategoryPlace[];
  unposted: number;
}

export interface IPeriodFlow {
  periodId: string;
  flow: MoneyFlow | null;
}

export interface ICategoryTilesInput {
  categories: Category[];
  insights: FinancialInsights | null;
  flows: IPeriodFlow[];
}

export interface ICategoryPeriodSummary {
  spent: number | null;
  earned: number | null;
}

export interface ICategoryBars {
  // Em % da altura do gráfico, como a linha da média.
  heights: number[];
  averageLine: number | null;
}

// Um período do histórico com o que a categoria moveu em cada lado.
export interface ICategoryMovement {
  item: IHistoryItem;
  spent: number;
  // null = as entradas do período não carregaram.
  earned: number | null;
}

export interface IMovementsInput {
  categoryId: string;
  insights: FinancialInsights;
  flows: IPeriodFlow[];
}

export interface IKindInput {
  movements: ICategoryMovement[];
  expenseAverage: number | null;
}

export interface ITileValues {
  amount: number | null;
  otherAmount: number;
  average: number | null;
  deltaPct: number | null;
}

export interface ITileValuesInput {
  categoryId: string;
  insights: FinancialInsights;
  movements: ICategoryMovement[];
}

export interface ICategoryAccountRow {
  key: string;
  name: string;
  amount: number;
}

export interface IPeriodTotal {
  text: string;
  // Só valor positivo leva cor.
  isColored: boolean;
}

export interface ICategoryStripTotalProps {
  label: string;
  value: number | null;
  flow: DeltaFlow;
  isLoading: boolean;
  periodId: string | null;
}

export interface ICategoryStripProps {
  summary: ICategoryPeriodSummary | null;
  segments: ICategorySegment[];
  selectedId: string | null;
  periodId: string | null;
  isLoading: boolean;
  onSelect: (id: string) => void;
}

export interface ISegmentContent {
  hasIcon: boolean;
  text: string;
}

export interface ICategorySegmentProps {
  segment: ICategorySegment;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export interface ICategoryChipProps {
  name: string;
  className?: string;
}

export interface ICategoryTileProps {
  tile: ICategoryTile;
  isSelected: boolean;
  isLoading: boolean;
  // Do período dos dados na tela: é a chave da troca dos valores.
  periodId: string | null;
  onSelect: (id: string) => void;
}

export interface ICategoryDeltaPillProps {
  tile: ICategoryTile;
}

export interface ICategoryChartProps {
  tile: ICategoryTile;
}

export interface IUndetailedCardProps {
  undetailed: IUndetailed;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export type IUndetailedSharesProps = Pick<IUndetailedCardProps, 'undetailed'>;

export interface ICategoryCardsProps {
  cards: ICategoryTile[];
  undetailed: IUndetailed | null;
  selectedId: string | null;
  periodId: string | null;
  loading: ICategoryLoading;
  // Houve entrada no período e ela ainda não tem cartão.
  hasIncomeSkeleton: boolean;
  onSelect: (id: string) => void;
}

export interface ICategoryShelfProps {
  tiles: ICategoryTile[];
  selectedId: string | null;
  periodId: string | null;
  loading: ICategoryLoading;
  // Sem valores não se sabe o que se moveu.
  isUnknown: boolean;
  onSelect: (id: string) => void;
  hidden: IHiddenCategoriesProps;
}

export interface ICategoryLoading {
  valuesLoading: boolean;
  // Alguma entrada do histórico ainda não respondeu.
  incomeLoading: boolean;
}

export interface ICategoryColumnsProps {
  tile: ICategoryTile;
  selectableIds: string[];
  onSelectPeriod: (periodId: string) => void;
}

export interface ICategoryActionsProps {
  tile: ICategoryTile;
  // Ocultar (do Moneyly) ou excluir (própria): a rota é a mesma.
  onRemove: (tile: ICategoryTile) => void;
}

export interface ICategoryPlacesProps extends ICategoryColumnsProps {
  periodId: string | null;
  accounts: ICategoryAccountRow[];
  // Parcelas da fatura sem as compras que caem nesta categoria.
  unposted: number;
}

export interface ICategoryPanelProps extends ICategoryActionsProps, ICategoryPlacesProps {
  isLoading: boolean;
  valuesError: boolean;
  incomeError: boolean;
  // Os valores na tela ainda são os do período anterior.
  isStale?: boolean;
  onRetry: () => void;
  onKeep: (id: string) => void;
}

export type ICategoryPanelValuesProps = Pick<ICategoryPanelProps, 'tile' | 'periodId'>;

export type ICategoryPanelBodyProps = Omit<ICategoryPanelProps, 'onRemove' | 'isStale' | 'onKeep'>;

export interface IHiddenCategoriesProps {
  // null sem erro = carregando.
  hidden: Category[] | null;
  hasError: boolean;
  spentById: Map<string, number>;
  onRetry: () => void;
}

export interface IHiddenSummaryProps {
  hidden: Category[] | null;
  hasError: boolean;
  spent: number;
}

// O que a API falsa da página devolve na lista.
export interface IServerOptions {
  names?: string[];
  own?: string[];
  // Meses com fatura informada sem as compras.
  unpostedMonths?: number[];
  places?: ICategoryPlace[];
}

// O corpo da resposta da API falsa.
export interface IMoneyFlowBody {
  data: MoneyFlow;
}

export interface IInsightsBody {
  data: FinancialInsights;
}

export interface IPlacesMockOptions {
  query: Record<'enabled', boolean>;
}

export interface ICategoryView extends ICategoryLoading {
  groups: ICategoryGroups;
  hidden: Category[] | null;
  summary: ICategoryPeriodSummary | null;
  segments: ICategorySegment[];
  undetailed: IUndetailed | null;
  period: FinancialInsights['period'] | null;
  periodId: string | null;
  // Id da categoria escolhida ou 'undetailed'.
  selectedId: string | null;
  // null com "Não detalhado" escolhido.
  selected: ICategoryTile | null;
  accounts: ICategoryAccountRow[];
  unposted: number;
  selectableIds: string[];
  hasIncomeSkeleton: boolean;
  hiddenError: boolean;
  spentById: Map<string, number>;
  select: (id: string) => void;
  selectPeriod: (periodId: string) => void;
  keep: (id: string) => void;
  remove: (tile: ICategoryTile) => void;
  retry: () => void;
  isLoading: boolean;
  isStale: boolean;
  listError: boolean;
  valuesError: boolean;
  incomeError: boolean;
  // A folha do celular e do tablet: abaixo de 1200 px não há painel ao lado.
  isSheetOpen: boolean;
  isWide: boolean;
  closeSheet: () => void;
  focusSelected: () => void;
}
// O que interessa de uma consulta para saber se ela ficou sem resposta.
export interface IQueryAnswer {
  data?: unknown;
  isError: boolean;
  fetchStatus: 'fetching' | 'paused' | 'idle';
  isPlaceholderData: boolean;
}

export interface ICategoryAccountsInput {
  categoryId: string;
  periodId: string;
  flows: IPeriodFlow[];
}

export interface ICategoryViewProps {
  view: ICategoryView;
}

export interface IUndetailedPanelProps {
  amount: number;
  period: FinancialInsights['period'];
  isStale: boolean;
  onKeep: (id: string) => void;
}

export interface IChooseInput {
  keptId: string | null;
  groups: ICategoryGroups;
  hasUndetailed: boolean;
}

export interface IRemovalInput {
  categories: Category[];
  tiles: ICategoryTile[];
  selectedId: string | null;
  // Solta o que aponta para a categoria removida.
  onRemoved: (id: string) => void;
}

export interface IFocusedItem {
  node: Element;
  id: string;
}
