import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { CardBills } from '@/api/generated/types/CardBills';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { undetailedOf } from '@/lib/card-bill';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  ICategoryChange,
  ICategoryDetail,
  IComparison,
  IComparisonInput,
  IHistoryCategory,
  IHistoryItem,
  IPanelAnnouncementInput,
  IPanelRow,
  IPanelView,
  IPanelViewInput,
  IRiver,
  ITotalChange,
  IUndetailedCard,
  IUndetailedCardsProps,
} from '@/types/routes-insights.type';
import { ptBR } from 'date-fns/locale';
import {
  CARD_UNPOSTED_CATEGORY_ID,
  CHANGE_KIND,
  CUT_NOTE_PREFIX,
  DAY_MONTH_PATTERN,
  FIRST_PERIOD_NOTE,
  INCOMPLETE_NOTE,
  LATE_NOTE_PREFIX,
  MAX_CHANGES,
  MINI_BAR_MAX_HEIGHT,
  MINI_BAR_MIN_HEIGHT,
  NEW_NOTE,
  NORMAL_NOTE,
  NORMAL_REFERENCE,
  OPEN_NOTE,
  OTHERS_COLOR,
  OTHERS_ID,
  OTHERS_NAME,
  PANEL_VIEW,
  PERIOD_NAME_PATTERN,
  STABLE_DELTA_PCT,
  UNDETAILED_ID,
  UNDETAILED_NAME,
  VERSUS_PREFIX,
} from './insights.constant';
import { seriesOf } from './river.helpers';

// O escolhido é o da resposta, não o do seletor: enquanto o novo carrega, o anterior fica na tela.
export const chosenItem = ({ history }: FinancialInsights): IHistoryItem | null => {
  const found = history.find((item) => item.isSelected);
  if (!found) return null;
  return found;
};

const categoryIn = (item: IHistoryItem | null, categoryId: string): IHistoryCategory | null => {
  if (!item) return null;
  const found = item.categories.find((category) => category.categoryId === categoryId);
  if (!found) return null;
  return found;
};

export const amountIn = (item: IHistoryItem | null, categoryId: string): number => {
  const category = categoryIn(item, categoryId);
  if (!category) return 0;
  return category.amount;
};

const dayMonth = (value: string): string =>
  FN_UTILS_DATE.formatInBusinessTZ(value, DAY_MONTH_PATTERN);

// Os que valem para a média, antes do escolhido.
const comparedItems = ({ history }: FinancialInsights): IHistoryItem[] => {
  const chosen = history.findIndex((item) => item.isSelected);
  return history.slice(0, Math.max(chosen, 0)).filter((item) => item.comparable);
};

const referenceOf = (insights: FinancialInsights): string => {
  const only = comparedItems(insights).at(-1);
  if (insights.spending.periodsCompared !== 1 || !only) return NORMAL_REFERENCE;
  return FN_UTILS_DATE.formatInBusinessTZ(only.startDate, PERIOD_NAME_PATTERN, ptBR);
};

const comparisonOf = ({ deltaPct, reference }: IComparisonInput): IComparison => {
  if (Math.abs(deltaPct) < STABLE_DELTA_PCT) return { pill: null, note: NORMAL_NOTE };
  const pill = describeFlowDelta(deltaPct, 'expense');
  if (!pill) return { pill: null, note: NORMAL_NOTE };
  return { pill: { ...pill, text: `${pill.text} ${VERSUS_PREFIX} ${reference}` }, note: '' };
};

const uncompared = (note: string): ITotalChange => ({
  kind: CHANGE_KIND.none,
  delta: null,
  pill: null,
  note,
});

const samePointChange = ({ spending }: FinancialInsights): ITotalChange => {
  const { samePoint } = spending;
  if (!samePoint) return uncompared(OPEN_NOTE);

  const cut = `${CUT_NOTE_PREFIX} ${dayMonth(samePoint.through)}`;
  const change: ITotalChange = { kind: CHANGE_KIND.samePoint, delta: null, pill: null, note: cut };
  const pct = samePoint.expenseDeltaPct;
  if (pct === null) {
    if (spending.expense > 0) change.note = `${NEW_NOTE}, ${cut}`;
    return change;
  }
  if (Math.abs(pct) < STABLE_DELTA_PCT) {
    change.note = `${NORMAL_NOTE}, ${cut}`;
    return change;
  }
  change.pill = describeFlowDelta(pct, 'expense');
  return change;
};

export const totalChange = (insights: FinancialInsights): ITotalChange => {
  const { spending } = insights;
  const item = chosenItem(insights);
  if (item?.isOpen) return samePointChange(insights);
  if (item?.dataThrough) return uncompared(`${LATE_NOTE_PREFIX} ${dayMonth(item.dataThrough)}`);
  if (item && !item.comparable) return uncompared(INCOMPLETE_NOTE);
  if (spending.periodsCompared === 0) return uncompared(FIRST_PERIOD_NOTE);

  let average = 0;
  if (spending.averageExpense) average = spending.averageExpense;
  const delta = spending.projectedExpense - average;
  const change: ITotalChange = { kind: CHANGE_KIND.average, delta, pill: null, note: NORMAL_NOTE };
  if (spending.deltaPct === null) {
    if (spending.projectedExpense > 0) change.note = NEW_NOTE;
    return change;
  }
  const reference = referenceOf(insights);
  return { ...change, ...comparisonOf({ deltaPct: spending.deltaPct, reference }) };
};

const colorOf = (river: IRiver, categoryId: string): string => {
  const series = seriesOf(river, categoryId);
  if (!series) return OTHERS_COLOR;
  return series.color;
};

export const categoryName = (insights: FinancialInsights, categoryId: string): string => {
  if (categoryId === CARD_UNPOSTED_CATEGORY_ID) return UNDETAILED_NAME;
  const found = insights.history
    .flatMap((item) => item.categories)
    .find((category) => category.categoryId === categoryId);
  if (!found) return '';
  return found.name;
};

// O painel e a URL chamam a fatura sem compras de 'undetailed'; o back, de 'card-unposted'.
export const selectionId = (categoryId: string): string => {
  if (categoryId === CARD_UNPOSTED_CATEGORY_ID) return UNDETAILED_ID;
  return categoryId;
};

// Média de cada categoria nos períodos comparados, inclusive da que zerou no escolhido:
// `insights.categories` só traz o que teve gasto nele.
const categoryAverages = (insights: FinancialInsights): Map<string, number> => {
  const { periodsCompared } = insights.spending;
  const sums = new Map<string, number>();
  for (const { categoryId, amount } of comparedItems(insights).flatMap((item) => item.categories)) {
    let sum = amount;
    const known = sums.get(categoryId);
    if (known) sum += known;
    sums.set(categoryId, sum);
  }
  const averages = new Map<string, number>();
  if (periodsCompared === 0) return averages;
  for (const [categoryId, sum] of sums) {
    averages.set(categoryId, Math.max(Math.round(sum / periodsCompared), 0));
  }
  for (const { categoryId, averageAmount } of insights.categories) {
    // Estorno maior que as compras deixa a média negativa: conta como não ter gasto antes.
    if (averageAmount !== null) averages.set(categoryId, Math.max(averageAmount, 0));
  }
  return averages;
};

const byDifference = (a: ICategoryChange, b: ICategoryChange): number => {
  let first = a.amount;
  if (a.delta !== null) first = Math.abs(a.delta);
  let second = b.amount;
  if (b.delta !== null) second = Math.abs(b.delta);
  return second - first || a.name.localeCompare(b.name);
};

export const categoryChanges = (insights: FinancialInsights, river: IRiver): ICategoryChange[] => {
  const compared = totalChange(insights).kind === CHANGE_KIND.average;
  const averages = categoryAverages(insights);
  const spent = new Map(insights.categories.map((item) => [item.categoryId, item.amount]));
  const ids = new Set(spent.keys());
  if (compared) for (const categoryId of averages.keys()) ids.add(categoryId);

  const changes = [...ids].map((categoryId): ICategoryChange => {
    let amount = 0;
    const own = spent.get(categoryId);
    if (own) amount = own;
    let delta: number | null = null;
    if (compared) {
      delta = amount;
      const average = averages.get(categoryId);
      if (average) delta -= average;
    }
    const name = categoryName(insights, categoryId);
    return { categoryId, name, color: colorOf(river, categoryId), amount, delta };
  });

  return changes
    .filter((change) => change.amount > 0 || change.delta !== 0)
    .sort(byDifference)
    .slice(0, MAX_CHANGES);
};

// Variação pequena não ganha cor: a média é o valor menos a diferença.
export const isStableChange = ({ amount, delta }: ICategoryChange): boolean => {
  if (delta === null) return true;
  const average = amount - delta;
  if (average === 0) return false;
  return (Math.abs(delta) / average) * 100 < STABLE_DELTA_PCT;
};

export const panelView = ({ insights, river, categoryId }: IPanelViewInput): IPanelView => {
  const summary: IPanelView = { kind: PANEL_VIEW.summary, id: null };
  if (!categoryId) return summary;
  if (categoryId === OTHERS_ID) {
    if (!river.series.some((series) => series.id === OTHERS_ID)) return summary;
    return { kind: PANEL_VIEW.others, id: OTHERS_ID };
  }

  let id = categoryId;
  if (categoryId === UNDETAILED_ID) id = CARD_UNPOSTED_CATEGORY_ID;
  // Pelo histórico inteiro: a linha de uma categoria que zerou abre mesmo fora das colunas.
  if (!insights.history.some((item) => categoryIn(item, id))) return summary;
  if (id === CARD_UNPOSTED_CATEGORY_ID) return { kind: PANEL_VIEW.undetailed, id: UNDETAILED_ID };
  return { kind: PANEL_VIEW.category, id };
};

const categoryComparison = (insights: FinancialInsights, categoryId: string): IComparison => {
  const none = { pill: null, note: '' };
  if (totalChange(insights).kind !== CHANGE_KIND.average) return none;

  const amount = amountIn(chosenItem(insights), categoryId);
  const average = categoryAverages(insights).get(categoryId);
  if (!average) {
    if (amount > 0) return { pill: null, note: NEW_NOTE };
    return none;
  }
  // Mesma casa decimal do back.
  const deltaPct = Number((((amount - average) / average) * 100).toFixed(1));
  return comparisonOf({ deltaPct, reference: referenceOf(insights) });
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
    height: Math.max((amounts[index] / tallest) * MINI_BAR_MAX_HEIGHT, MINI_BAR_MIN_HEIGHT),
    selected: period.id === item?.periodId,
  }));

  const detail: ICategoryDetail = {
    ...categoryComparison(insights, categoryId),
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

// A fatura devida do período atual pode fechar em outro: só as que fecham dentro deste.
const closesIn = (
  closingDate: string | null,
  { startDate, endDate }: FinancialInsights['period']
): boolean => {
  if (!closingDate) return false;
  const day = FN_UTILS_DATE.businessDay(closingDate);
  return day >= FN_UTILS_DATE.businessDay(startDate) && day < FN_UTILS_DATE.businessDay(endDate);
};

// Vazio quando as partes não fecham com o bloco: melhor só o total que uma divisão errada.
export const undetailedCards = (
  bills: CardBills['bills'],
  { period, total }: IUndetailedCardsProps
): IUndetailedCard[] => {
  // Duas faturas do mesmo cartão no período viram uma linha só.
  const byCard = new Map<string, IUndetailedCard>();
  for (const bill of bills.filter((item) => closesIn(item.closingDate, period))) {
    const { accountId, name } = bill;
    const card = { accountId, name, amount: undetailedOf(bill) };
    if (card.amount <= 0) continue;
    const known = byCard.get(accountId);
    if (known) card.amount += known.amount;
    byCard.set(accountId, card);
  }
  const cards = [...byCard.values()];
  const sum = cards.reduce((rest, card) => rest + card.amount, 0);
  if (sum !== total) return [];
  return cards;
};
