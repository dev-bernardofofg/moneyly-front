import { FN_UTILS_DATE } from '@/lib/date';
import type {
  IBuildRiverInput,
  IHistoryItem,
  IRiver,
  IRiverCategory,
  IRiverPeriod,
  IRiverSeries,
} from '@/types/routes-insights.type';
import { ptBR } from 'date-fns/locale';
import {
  CARD_UNPOSTED_CATEGORY_ID,
  OTHERS_COLOR,
  OTHERS_ID,
  OTHERS_NAME,
  PERIOD_NAME_PATTERN,
  SERIES_COLORS,
  TOP_CATEGORIES,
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
