import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  ICategoryChange,
  IChangeList,
  IComparison,
  IComparisonInput,
  IHistoryCategory,
  IHistoryItem,
  IRiver,
  ITotalChange,
} from '@/types/routes-insights.type';
import { ptBR } from 'date-fns/locale';
import { UNDETAILED_ID } from '@/constants/insights.constant';
import {
  AVERAGE_PREFIX,
  CARD_UNPOSTED_CATEGORY_ID,
  CHANGE_KIND,
  CUT_NOTE_PREFIX,
  DAY_MONTH_PATTERN,
  FIRST_PERIOD_NOTE,
  IN_PREFIX,
  INCOMPLETE_NOTE,
  LATE_NOTE_PREFIX,
  MAX_CHANGES,
  NEW_NOTE,
  NORMAL_NOTE,
  NORMAL_REFERENCE,
  OPEN_NOTE,
  OTHERS_COLOR,
  PERIOD_NAME_PATTERN,
  periodsLabel,
  SHARE_SUFFIX,
  STABLE_DELTA_PCT,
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

export const categoryIn = (
  item: IHistoryItem | null,
  categoryId: string
): IHistoryCategory | null => {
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

// Só quando a média é de um período e ele está à vista.
const comparedName = (insights: FinancialInsights): string | null => {
  const only = comparedItems(insights).at(-1);
  if (insights.spending.periodsCompared !== 1 || !only) return null;
  return FN_UTILS_DATE.formatInBusinessTZ(only.startDate, PERIOD_NAME_PATTERN, ptBR);
};

const referenceOf = (insights: FinancialInsights): string => {
  const name = comparedName(insights);
  if (name) return name;
  return NORMAL_REFERENCE;
};

// Mesma casa decimal do back.
const deltaPctOf = (amount: number, average: number): number =>
  Number((((amount - average) / average) * 100).toFixed(1));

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

export const colorOf = (river: IRiver, categoryId: string): string => {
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
  // Divide pelos períodos somados aqui: `periodsCompared` conta também os de fora da janela.
  const compared = comparedItems(insights);
  const sums = new Map<string, number>();
  for (const { categoryId, amount } of compared.flatMap((item) => item.categories)) {
    let sum = amount;
    const known = sums.get(categoryId);
    if (known) sum += known;
    sums.set(categoryId, sum);
  }
  const averages = new Map<string, number>();
  for (const [categoryId, sum] of sums) {
    averages.set(categoryId, Math.max(Math.round(sum / compared.length), 0));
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

  return changes.filter((change) => change.amount > 0 || change.delta !== 0).sort(byDifference);
};

// Com comparação, só o que mais mudou. Sem ela a lista é "Para onde foi" e tem que fechar a soma.
export const changeList = (insights: FinancialInsights, river: IRiver): IChangeList => {
  const changes = categoryChanges(insights, river);
  const rows = changes.slice(0, MAX_CHANGES);
  if (totalChange(insights).kind === CHANGE_KIND.average) return { rows, rest: null };
  const left = changes.slice(MAX_CHANGES);
  // Uma só de fora: ela mesma ocupa a linha.
  if (left.length < 2) return { rows: changes, rest: null };
  const amount = left.reduce((total, change) => total + change.amount, 0);
  return { rows, rest: { count: left.length, amount } };
};

// Variação pequena não ganha cor: a média é o valor menos a diferença.
export const isStableChange = ({ amount, delta }: ICategoryChange): boolean => {
  if (delta === null) return true;
  const average = amount - delta;
  if (average === 0) return false;
  return Math.abs(deltaPctOf(amount, average)) < STABLE_DELTA_PCT;
};

export const categoryComparison = (
  insights: FinancialInsights,
  categoryId: string
): IComparison => {
  const none = { pill: null, note: '' };
  if (totalChange(insights).kind !== CHANGE_KIND.average) return none;

  const amount = amountIn(chosenItem(insights), categoryId);
  const average = categoryAverages(insights).get(categoryId);
  if (!average) {
    if (amount > 0) return { pill: null, note: NEW_NOTE };
    return none;
  }
  return comparisonOf({
    deltaPct: deltaPctOf(amount, average),
    reference: referenceOf(insights),
  });
};

// Participação no período e média da categoria, para quem teve gasto nele.
export const categoryFacts = (insights: FinancialInsights, categoryId: string): string[] => {
  const listed = insights.categories.find((category) => category.categoryId === categoryId);
  if (!listed) return [];
  const facts = [`${FN_UTILS_NUMBERS.formatShare(listed.share)} ${SHARE_SUFFIX}`];
  const average = listed.averageAmount;
  if (totalChange(insights).kind !== CHANGE_KIND.average) return facts;
  if (average === null || average <= 0) return facts;
  const money = FN_UTILS_NUMBERS.formatCurrency(average);
  const name = comparedName(insights);
  if (name) return [...facts, `${money} ${IN_PREFIX} ${name}`];
  return [...facts, `${AVERAGE_PREFIX} ${money}`];
};

export const totalAverageNote = (insights: FinancialInsights): string => {
  if (totalChange(insights).kind !== CHANGE_KIND.average) return '';
  const { averageExpense, periodsCompared } = insights.spending;
  if (averageExpense === null || averageExpense <= 0) return '';
  const money = FN_UTILS_NUMBERS.formatCurrency(averageExpense);
  const name = comparedName(insights);
  if (name) return `${money} ${IN_PREFIX} ${name}`;
  return `${AVERAGE_PREFIX} ${money} ${IN_PREFIX} ${periodsLabel(periodsCompared)}`;
};
