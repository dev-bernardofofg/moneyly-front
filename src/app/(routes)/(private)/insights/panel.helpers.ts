import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  ICategoryDetail,
  IPanelAnnouncementInput,
  IPanelRow,
  IPanelView,
  IPanelViewInput,
  IRiver,
} from '@/types/routes-insights.type';
import { OTHERS_ID, UNDETAILED_ID } from '@/constants/insights.constant';
import {
  CARD_UNPOSTED_CATEGORY_ID,
  MINI_BAR_MAX_HEIGHT,
  MINI_BAR_MIN_HEIGHT,
  OTHERS_NAME,
  PANEL_VIEW,
  UNDETAILED_NAME,
} from './insights.constant';
import {
  chosenItem,
  categoryIn,
  amountIn,
  colorOf,
  categoryName,
  categoryComparison,
  categoryFacts,
} from './panel-comparison.helpers';
import { roundedAmount } from './river-labels.helpers';

export const panelView = ({ insights, river, categoryId }: IPanelViewInput): IPanelView => {
  const summary: IPanelView = { kind: PANEL_VIEW.summary, id: null };
  if (!categoryId) return summary;
  if (categoryId === OTHERS_ID) {
    if (!river.series.some((series) => series.id === OTHERS_ID)) return summary;
    return { kind: PANEL_VIEW.others, id: OTHERS_ID };
  }

  let id = categoryId;
  if (categoryId === UNDETAILED_ID) id = CARD_UNPOSTED_CATEGORY_ID;
  // A linha de uma categoria que zerou abre mesmo fora das colunas e do histórico.
  const isZeroed = insights.zeroedCategories.some((category) => category.categoryId === id);
  if (!isZeroed && !insights.history.some((item) => categoryIn(item, id))) return summary;
  if (id === CARD_UNPOSTED_CATEGORY_ID) return { kind: PANEL_VIEW.undetailed, id: UNDETAILED_ID };
  return { kind: PANEL_VIEW.category, id };
};

export const categoryDetail = (
  { insights, river }: Pick<IPanelViewInput, 'insights' | 'river'>,
  categoryId: string
): ICategoryDetail => {
  const item = chosenItem(insights);
  const own = categoryIn(item, categoryId);
  const amounts = river.periods.map((period) => {
    const history = insights.history.find((entry) => entry.periodId === period.id);
    if (!history) return 0;
    return amountIn(history, categoryId);
  });
  const tallest = Math.max(...amounts, 1);

  const columns = river.periods.map((period, index) => ({
    periodId: period.id,
    name: period.name,
    amount: amounts[index],
    text: FN_UTILS_NUMBERS.shortAmount(amounts[index]),
    roundedText: roundedAmount(amounts[index]),
    height: Math.max((amounts[index] / tallest) * MINI_BAR_MAX_HEIGHT, MINI_BAR_MIN_HEIGHT),
    selected: period.id === item?.periodId,
  }));

  const detail: ICategoryDetail = {
    ...categoryComparison(insights, categoryId),
    facts: categoryFacts(insights, categoryId),
    name: categoryName(insights, categoryId),
    color: colorOf(river, categoryId),
    amount: 0,
    unposted: 0,
    count: 0,
    columns,
  };
  if (own) {
    detail.amount = own.amount;
    detail.unposted = own.unposted;
    detail.count = own.count;
  }
  return detail;
};

export const othersRows = (insights: FinancialInsights, river: IRiver): IPanelRow[] => {
  const others = river.series.find((series) => series.id === OTHERS_ID);
  if (!others) return [];
  const item = chosenItem(insights);
  return others.categoryIds
    .map((categoryId) => ({
      categoryId,
      name: categoryName(insights, categoryId),
      color: others.color,
      amount: amountIn(item, categoryId),
    }))
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount);
};

const openedOf = (
  { insights, river }: Pick<IPanelViewInput, 'insights' | 'river'>,
  { kind, id }: IPanelView
): Pick<IPanelRow, 'name' | 'amount'> | null => {
  const item = chosenItem(insights);
  if (kind === PANEL_VIEW.category) {
    return { name: categoryName(insights, id), amount: amountIn(item, id) };
  }
  if (kind === PANEL_VIEW.undetailed) {
    return { name: UNDETAILED_NAME, amount: amountIn(item, CARD_UNPOSTED_CATEGORY_ID) };
  }
  if (kind !== PANEL_VIEW.others) return null;
  const rows = othersRows(insights, river);
  return { name: OTHERS_NAME, amount: rows.reduce((total, row) => total + row.amount, 0) };
};

// Anunciado só quando algo abre; o resumo não fala.
export const panelAnnouncement = ({ view, ...input }: IPanelAnnouncementInput): string => {
  const opened = openedOf(input, view);
  if (!opened) return '';
  return `${opened.name}, ${FN_UTILS_NUMBERS.formatCurrency(opened.amount)}`;
};

// Quanto os estornos tiram do total: a soma das categorias passa dele.
export const refundOf = (insights: FinancialInsights): number => {
  const item = chosenItem(insights);
  if (!item) return 0;
  const sum = item.categories.reduce((total, category) => total + category.amount, 0);
  return Math.max(sum - insights.spending.expense, 0);
};
