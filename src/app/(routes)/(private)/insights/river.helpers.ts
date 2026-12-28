import { FN_UTILS_DATE } from '@/lib/date';
import type {
  IBuildRiverInput,
  IHistoryItem,
  IRiver,
  IRiverCategory,
  IRiverDrawnSeries,
  IRiverHeightInput,
  IRiverLegendInput,
  IRiverLit,
  IRiverPeriod,
  IRiverSeries,
  RiverShapeState,
} from '@/types/routes-insights.type';
import { ptBR } from 'date-fns/locale';
import { OTHERS_ID, UNDETAILED_ID } from '@/constants/insights.constant';
import {
  CARD_UNPOSTED_CATEGORY_ID,
  CHART_HEIGHT,
  COMPACT_CHART_HEIGHT,
  HEADER_GAP,
  HEADER_HEIGHT,
  OTHERS_COLOR,
  OTHERS_NAME,
  PERIOD_NAME_PATTERN,
  SERIES_COLORS,
  TOP_CATEGORIES,
  UNDETAILED_NAME,
  UPCOMING_ID,
  UPCOMING_NAME,
} from './insights.constant';

// Tocar num período à vista não mexe nas colunas: a janela que começa em firstPeriodId
// vale enquanto contiver o escolhido.
const windowStart = ({ insights, maxPeriods, firstPeriodId }: IBuildRiverInput): number => {
  const { history } = insights;
  const lastStart = Math.max(history.length - maxPeriods, 0);
  const selected = history.findIndex((item) => item.isSelected);
  const first = history.findIndex((item) => item.periodId === firstPeriodId);
  const keeps = first >= 0 && selected >= first && selected < first + maxPeriods;
  if (keeps) return Math.min(first, lastStart);
  if (selected >= 0 && selected < lastStart) return Math.max(selected - maxPeriods + 1, 0);
  return lastStart;
};

const visiblePeriods = (input: IBuildRiverInput): IHistoryItem[] => {
  const start = windowStart(input);
  return input.insights.history.slice(start, start + input.maxPeriods);
};

const periodStatus = (item: IHistoryItem): IRiverPeriod['status'] => {
  if (item.isOpen) return 'open';
  if (item.dataThrough) return 'late';
  if (!item.comparable) return 'partial';
  return null;
};

const toPeriod = (item: IHistoryItem): IRiverPeriod => ({
  id: item.periodId,
  name: FN_UTILS_DATE.formatInBusinessTZ(item.startDate, PERIOD_NAME_PATTERN, ptBR),
  total: Math.max(item.expense, 0),
  isOpen: item.isOpen,
  status: periodStatus(item),
  dataThrough: item.dataThrough,
});

const amountOf = (item: IHistoryItem, categoryId: string): number => {
  const category = item.categories.find((entry) => entry.categoryId === categoryId);
  if (!category) return 0;
  return category.amount;
};

// Da maior soma à vista para a menor. "Não detalhado" não disputa lugar.
const rankCategories = (items: IHistoryItem[]): IRiverCategory[] => {
  const ranked = new Map<string, IRiverCategory>();
  for (const { categoryId, name, amount } of items.flatMap((item) => item.categories)) {
    if (categoryId === CARD_UNPOSTED_CATEGORY_ID) continue;
    let total = amount;
    const known = ranked.get(categoryId);
    if (known) total += known.total;
    ranked.set(categoryId, { id: categoryId, name, total });
  }
  return [...ranked.values()].sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
};

const toSeries = (items: IHistoryItem[]): IRiverSeries[] => {
  const ranked = rankCategories(items);
  const series = ranked.slice(0, TOP_CATEGORIES).map(({ id, name }, index) => ({
    id,
    name,
    color: SERIES_COLORS[index],
    amounts: items.map((item) => amountOf(item, id)),
    categoryIds: [id],
  }));

  const categoryIds = ranked.slice(TOP_CATEGORIES).map((category) => category.id);
  if (categoryIds.length === 0) return series;

  const amounts = items.map((item) => categoryIds.reduce((sum, id) => sum + amountOf(item, id), 0));
  const others = { id: OTHERS_ID, name: OTHERS_NAME, color: OTHERS_COLOR, amounts, categoryIds };
  return [...series, others];
};

const upcomingOf = (item: IHistoryItem): number => {
  if (!item.isOpen) return 0;
  return Math.max(item.projectedExpense - item.expense, 0);
};

export const buildRiver = (input: IBuildRiverInput): IRiver => {
  const items = visiblePeriods(input);
  return {
    periods: items.map(toPeriod),
    series: toSeries(items),
    undetailed: items.map((item) => amountOf(item, CARD_UNPOSTED_CATEGORY_ID)),
    upcoming: items.map(upcomingOf),
  };
};

export const seriesOf = (river: IRiver, categoryId: string): IRiverSeries | null => {
  const found = river.series.find(
    (series) => series.id === categoryId || series.categoryIds.includes(categoryId)
  );
  if (!found) return null;
  return found;
};

// Tudo que vira bloco, de baixo para cima.
export const drawnSeries = (river: IRiver): IRiverDrawnSeries[] => {
  const categories = river.series.map(({ id, name, color, amounts }) => ({
    id,
    name,
    color,
    amounts,
    dashed: false,
    tappable: true,
  }));
  const undetailed = {
    id: UNDETAILED_ID,
    name: UNDETAILED_NAME,
    color: OTHERS_COLOR,
    amounts: river.undetailed,
    dashed: true,
    tappable: true,
  };
  const upcoming = {
    id: UPCOMING_ID,
    name: UPCOMING_NAME,
    color: OTHERS_COLOR,
    amounts: river.upcoming,
    dashed: true,
    tappable: false,
  };
  return [...categories, undetailed, upcoming];
};

// Sem valor algum à vista não há o que desenhar: ficam só os botões dos períodos.
export const chartHeight = ({ river, compact }: IRiverHeightInput): number => {
  const hasAmounts = drawnSeries(river).some((series) => series.amounts.some((value) => value > 0));
  if (!hasAmounts) return HEADER_HEIGHT + HEADER_GAP;
  if (compact) return COMPACT_CHART_HEIGHT;
  return CHART_HEIGHT;
};

// Id da série que fica acesa: categoria dobrada acende "Demais". Sem nada à vista, nenhuma.
export const litSeriesId = ({ river, activeSeriesId }: IRiverLit): string | null => {
  if (!activeSeriesId) return null;
  let id = activeSeriesId;
  if (id === CARD_UNPOSTED_CATEGORY_ID) id = UNDETAILED_ID;
  const category = seriesOf(river, id);
  if (category) id = category.id;
  const found = drawnSeries(river).find((series) => series.id === id && series.tappable);
  if (!found || !found.amounts.some((amount) => amount > 0)) return null;
  return found.id;
};

// Período escolhido fora da janela: vale o último.
export const periodIndex = (river: IRiver, periodId: string): number => {
  const index = river.periods.findIndex((period) => period.id === periodId);
  if (index >= 0) return index;
  return river.periods.length - 1;
};

export const shapeState = (litId: string | null, seriesId: string): RiverShapeState => {
  if (!litId) return 'idle';
  if (litId === seriesId) return 'lit';
  return 'dimmed';
};

// A legenda: o que dá para tocar e tem valor no período escolhido. A acesa fica mesmo sem valor,
// para o teclado poder apagá-la.
export const legendSeries = ({ river, index, litId }: IRiverLegendInput): IRiverDrawnSeries[] =>
  drawnSeries(river).filter(
    (series) => series.tappable && (series.amounts[index] > 0 || series.id === litId)
  );
