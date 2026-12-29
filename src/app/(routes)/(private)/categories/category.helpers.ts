import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { DeltaFlow } from '@/types/components-cards.type';
import type {
  CategoryTileKind,
  ICategoryAccountRow,
  ICategoryAccountsInput,
  ICategoryBars,
  ICategoryColumn,
  ICategoryGroups,
  ICategoryLoading,
  ICategoryMovement,
  ICategoryPeriodSummary,
  ICategoryTile,
  ICategoryTilesInput,
  IKindInput,
  IMovementsInput,
  IPeriodFlow,
  IPeriodTotal,
  IQueryAnswer,
  ITileValues,
  ITileValuesInput,
} from '@/types/routes-categories.type';
import { ptBR } from 'date-fns/locale';
import { PERIOD_NAME_PATTERN } from '../insights/insights.constant';
import { amountIn } from '../insights/panel-comparison.helpers';
import {
  AVERAGE_DIRECTION_WORDS,
  CATEGORY_TILE_KIND,
  CHART_CHAR_WIDTH_PX,
  CHART_COLUMN_GAP_PX,
  CHART_DENSE_COLUMNS,
  CHART_DENSE_GAP_PX,
  CHART_THIN_CHARS,
  CHART_THIN_CHAR_WIDTH_PX,
  CHART_WIDE_CHARS,
  CHART_WIDE_CHAR_WIDTH_PX,
  CHART_LABEL_PADDING_PX,
  EXPENSE_WORDS,
  INCOME_WORDS,
  LOADING_VALUE_WORDS,
  MIN_BAR_PCT,
  NEVER_USED_WORDS,
  ON_AVERAGE_WORDS,
  OWN_SUFFIX,
  SEE_DETAIL_WORDS,
  SHORT_MONTH_LENGTH,
  STILL_AVERAGE_WORDS,
  STILL_WORDS,
  UNAVAILABLE_AMOUNT,
  UNAVAILABLE_VALUE_WORDS,
  ZERO_BAR_PCT,
  UNKNOWN_ACCOUNT_NAME,
} from './category.constant';
import { isGlobalCategory } from './category.utils';

const total = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

// O back manda média 0 para categoria sem gasto nos períodos comparáveis: vale como sem média.
const usableAverage = (value: number | null): number | null => {
  if (value === null || value <= 0) return null;
  return value;
};

const earnedIn = (flows: IPeriodFlow[], periodId: string, categoryId: string): number | null => {
  const found = flows.find((entry) => entry.periodId === periodId);
  if (!found || !found.flow) return null;
  const rows = found.flow.income.filter((row) => row.categoryId === categoryId);
  return total(rows.map((row) => row.amount));
};

const movementsOf = ({ categoryId, insights, flows }: IMovementsInput): ICategoryMovement[] =>
  insights.history.map((item) => {
    const spent = amountIn(item, categoryId);
    const earned = earnedIn(flows, item.periodId, categoryId);
    return { item, spent, earned };
  });

const expenseAverageOf = (insights: FinancialInsights, categoryId: string): number | null => {
  const rows = [...insights.categories, ...insights.zeroedCategories];
  const found = rows.find((row) => row.categoryId === categoryId);
  if (!found) return null;
  return usableAverage(found.averageAmount);
};

const kindOf = ({ movements, expenseAverage }: IKindInput): CategoryTileKind => {
  const spent = total(movements.map((movement) => movement.spent));
  const earned = total(movements.map((movement) => movement.earned || 0));
  // Estorno deixa a soma do gasto em zero ou negativa: sem entrada não é entrada, e há histórico.
  if (earned > 0 && earned > spent) return CATEGORY_TILE_KIND.income;
  const hasSpending = movements.some((movement) => movement.spent !== 0);
  if (hasSpending || expenseAverage !== null) return CATEGORY_TILE_KIND.expense;
  const isLoading = movements.some((movement) => movement.earned === null);
  if (isLoading) return CATEGORY_TILE_KIND.unknown;
  return CATEGORY_TILE_KIND.unused;
};

const selectedOf = (movements: ICategoryMovement[]): ICategoryMovement | undefined =>
  movements.find((movement) => movement.item.isSelected);

const expenseValues = ({ categoryId, insights, movements }: ITileValuesInput): ITileValues => {
  const found = insights.categories.find((row) => row.categoryId === categoryId);
  const selected = selectedOf(movements);
  const values: ITileValues = {
    amount: 0,
    otherAmount: 0,
    average: expenseAverageOf(insights, categoryId),
    deltaPct: null,
  };
  if (selected && selected.earned !== null) values.otherAmount = selected.earned;
  if (!found) return values;
  values.amount = found.amount;
  if (values.average !== null) values.deltaPct = found.deltaPct;
  return values;
};

// A API não manda média de entrada: sai dos períodos comparáveis anteriores ao escolhido.
const incomeAverageOf = (movements: ICategoryMovement[]): number | null => {
  const selected = selectedOf(movements);
  if (!selected) return null;
  const compared = movements.filter(
    ({ item }) => item.comparable && item.startDate < selected.item.startDate
  );
  if (compared.length === 0) return null;
  if (compared.some((movement) => movement.earned === null)) return null;
  const sum = total(compared.map((movement) => movement.earned || 0));
  return usableAverage(Math.round(sum / compared.length));
};

const incomeValues = ({ categoryId, insights, movements }: ITileValuesInput): ITileValues => {
  const selected = selectedOf(movements);
  const found = insights.categories.find((row) => row.categoryId === categoryId);
  const values: ITileValues = {
    amount: null,
    otherAmount: 0,
    average: incomeAverageOf(movements),
    deltaPct: null,
  };
  if (found) values.otherAmount = found.amount;
  if (selected) values.amount = selected.earned;
  if (values.amount && values.average !== null) {
    values.deltaPct = ((values.amount - values.average) / values.average) * 100;
  }
  return values;
};

const valuesOf = (kind: CategoryTileKind, input: ITileValuesInput): ITileValues => {
  if (kind === CATEGORY_TILE_KIND.expense) return expenseValues(input);
  if (kind === CATEGORY_TILE_KIND.income) return incomeValues(input);
  const values: ITileValues = { amount: null, otherAmount: 0, average: null, deltaPct: null };
  if (kind === CATEGORY_TILE_KIND.unused) values.amount = 0;
  return values;
};

// Sem tipo definido, a coluna segue as entradas: 0 no que carregou, null no que falta.
const columnsOf = (kind: CategoryTileKind, movements: ICategoryMovement[]): ICategoryColumn[] =>
  movements.map(({ item, spent, earned }) => {
    let amount: number | null = earned;
    if (kind === CATEGORY_TILE_KIND.expense) amount = spent;
    const month = FN_UTILS_DATE.formatInBusinessTZ(item.startDate, PERIOD_NAME_PATTERN, ptBR);
    return { periodId: item.periodId, month, amount, isSelected: item.isSelected };
  });

const tileOf = (category: Category, { insights, flows }: ICategoryTilesInput): ICategoryTile => {
  const { id, name } = category;
  const isOwn = !isGlobalCategory(category);
  if (!insights) {
    return {
      id,
      name,
      isOwn,
      kind: CATEGORY_TILE_KIND.unknown,
      amount: null,
      otherAmount: 0,
      average: null,
      deltaPct: null,
      columns: [],
    };
  }

  const movements = movementsOf({ categoryId: id, insights, flows });
  const kind = kindOf({ movements, expenseAverage: expenseAverageOf(insights, id) });
  const values = valuesOf(kind, { categoryId: id, insights, movements });
  return { id, name, isOwn, kind, ...values, columns: columnsOf(kind, movements) };
};

// 0 gastou, 1 entrou, 2 parada, 3 nunca usada ou ainda sem tipo.
const groupOf = ({ kind, amount }: ICategoryTile): number => {
  if (kind === CATEGORY_TILE_KIND.expense && amount) return 0;
  if (kind === CATEGORY_TILE_KIND.income && amount) return 1;
  if (kind === CATEGORY_TILE_KIND.expense || kind === CATEGORY_TILE_KIND.income) return 2;
  return 3;
};

const weightOf = (tile: ICategoryTile): number => {
  const group = groupOf(tile);
  if (group < 2) return tile.amount || 0;
  if (group === 2) return tile.average || 0;
  return 0;
};

const byScreenOrder = (a: ICategoryTile, b: ICategoryTile): number =>
  groupOf(a) - groupOf(b) || weightOf(b) - weightOf(a) || a.name.localeCompare(b.name, 'pt-BR');

export const buildCategoryTiles = (input: ICategoryTilesInput): ICategoryTile[] =>
  input.categories.map((category) => tileOf(category, input)).sort(byScreenOrder);

// Entrada ainda sem valor já é cartão: ela se moveu, só falta o número.
const hasCard = ({ kind, amount }: ICategoryTile): boolean => {
  if (amount === null) return kind === CATEGORY_TILE_KIND.income;
  return amount !== 0;
};

export const splitTiles = (tiles: ICategoryTile[]): ICategoryGroups => ({
  cards: tiles.filter(hasCard),
  shelf: tiles.filter((tile) => !hasCard(tile)),
});

export const rowsFor = (count: number, columns: number): number => Math.ceil(count / columns);

export const chartGap = (columns: number): number => {
  if (columns >= CHART_DENSE_COLUMNS) return CHART_DENSE_GAP_PX;
  return CHART_COLUMN_GAP_PX;
};

const charWidth = (char: string): number => {
  if (CHART_THIN_CHARS.includes(char)) return CHART_THIN_CHAR_WIDTH_PX;
  if (CHART_WIDE_CHARS.includes(char)) return CHART_WIDE_CHAR_WIDTH_PX;
  return CHART_CHAR_WIDTH_PX;
};

const labelWidth = (label: string): number =>
  total([...label].map(charWidth)) + CHART_LABEL_PADDING_PX;

// Ou todos os valores cabem nas colunas, ou nenhum aparece.
export const labelsFit = (labels: string[], width: number): boolean => {
  const column = (width - chartGap(labels.length) * (labels.length - 1)) / labels.length;
  return labels.every((label) => labelWidth(label) <= column);
};

export const flowOf = (kind: CategoryTileKind): DeltaFlow => {
  if (kind === CATEGORY_TILE_KIND.income) return 'income';
  return 'expense';
};

const deltaWords = ({ kind, deltaPct }: ICategoryTile): string => {
  if (deltaPct === null) return '';
  const pill = describeFlowDelta(deltaPct, flowOf(kind));
  if (!pill) return `, ${ON_AVERAGE_WORDS}`;
  return `, ${pill.text} ${AVERAGE_DIRECTION_WORDS[pill.direction]}`;
};

const valueWords = (tile: ICategoryTile): string => {
  const { kind, amount, average } = tile;
  if (kind === CATEGORY_TILE_KIND.unknown || amount === null) return UNAVAILABLE_VALUE_WORDS;
  if (kind === CATEGORY_TILE_KIND.unused) return NEVER_USED_WORDS;
  if (amount === 0) {
    if (average === null) return STILL_WORDS;
    return `${STILL_WORDS}, ${STILL_AVERAGE_WORDS} ${FN_UTILS_NUMBERS.formatCurrency(average)}`;
  }
  let verb = EXPENSE_WORDS;
  if (kind === CATEGORY_TILE_KIND.income) verb = INCOME_WORDS;
  return `${verb} ${FN_UTILS_NUMBERS.formatCurrency(amount)}${deltaWords(tile)}`;
};

const spokenName = ({ name, isOwn }: ICategoryTile): string => {
  if (!isOwn) return name;
  return `${name}, ${OWN_SUFFIX}`;
};

export const describeTile = (tile: ICategoryTile): string =>
  `${spokenName(tile)}: ${valueWords(tile)}. ${SEE_DETAIL_WORDS}`;

// Na primeira carga o valor ainda não falhou: o nome não pode dizer "indisponível".
export const describeLoadingTile = (tile: ICategoryTile): string =>
  `${spokenName(tile)}: ${LOADING_VALUE_WORDS}. ${SEE_DETAIL_WORDS}`;

// Valor inteiro dos blocos: "R$ 1.840", com o sinal antes da moeda.
export const wholeMoney = (cents: number): string => {
  const text = `R$ ${FN_UTILS_NUMBERS.formatWholeAmount(Math.abs(cents))}`;
  if (cents < 0) return `− ${text}`;
  return text;
};

export const tileAmountText = ({ kind, amount }: ICategoryTile): string => {
  if (amount === null) return UNAVAILABLE_AMOUNT;
  if (kind === CATEGORY_TILE_KIND.income && amount > 0) return `+ ${wholeMoney(amount)}`;
  return wholeMoney(amount);
};

export const periodTotal = (value: number | null, flow: DeltaFlow): IPeriodTotal => {
  if (value === null) return { text: UNAVAILABLE_AMOUNT, isColored: false };
  if (value === 0) return { text: wholeMoney(0), isColored: false };
  // Estorno maior que o gasto inverte o sinal de "Saiu".
  const isIn = (flow === 'income') === value > 0;
  let sign = '−';
  if (isIn) sign = '+';
  return { text: `${sign} ${wholeMoney(Math.abs(value))}`, isColored: value > 0 };
};

export const shortMonth = (month: string): string =>
  `${month.charAt(0).toUpperCase()}${month.slice(1, SHORT_MONTH_LENGTH)}`;

export const categoryBars = ({ columns, average }: ICategoryTile): ICategoryBars => {
  const amounts = columns.map((column) => column.amount || 0);
  let scale = Math.max(0, ...amounts);
  if (average !== null) scale = Math.max(scale, average);

  const heights = amounts.map((amount) => {
    if (amount <= 0) return ZERO_BAR_PCT;
    return Math.max((amount / scale) * 100, MIN_BAR_PCT);
  });
  let averageLine: number | null = null;
  if (average !== null) averageLine = (average / scale) * 100;
  return { heights, averageLine };
};

export const periodSummary = (insights: FinancialInsights): ICategoryPeriodSummary => ({
  spent: insights.spending.expense,
  earned: insights.spending.income,
});

// Valor que ainda espera as entradas é carregando, não indisponível.
export const isTileLoading = (tile: ICategoryTile, loading: ICategoryLoading): boolean =>
  loading.valuesLoading || (loading.incomeLoading && tile.amount === null);

export const categoryAccounts = ({
  categoryId,
  periodId,
  flows,
}: ICategoryAccountsInput): ICategoryAccountRow[] => {
  const found = flows.find((entry) => entry.periodId === periodId);
  if (!found || !found.flow) return [];
  const { income, accounts } = found.flow;
  return income
    .filter((row) => row.categoryId === categoryId)
    .map(({ accountId, amount }) => {
      const account = accounts.find((item) => item.accountId === accountId);
      let name = UNKNOWN_ACCOUNT_NAME;
      if (account) name = account.name;
      return { key: accountId, name, amount };
    });
};

// Sem rede a consulta fica pausada e nunca vira erro: sem dado do que foi pedido, conta como erro.
export const hasNoAnswer = ({
  data,
  isError,
  fetchStatus,
  isPlaceholderData,
}: IQueryAnswer): boolean => {
  const isPaused = fetchStatus === 'paused';
  if (isPaused && isPlaceholderData) return true;
  if (data !== undefined) return false;
  return isError || isPaused;
};
