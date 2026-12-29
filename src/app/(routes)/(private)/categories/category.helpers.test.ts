import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { ICategoryTile, IPeriodFlow } from '@/types/routes-categories.type';
import { describe, expect, it } from 'vitest';
import { historyCategory, historyItem } from '../insights/insights.fixtures';
import {
  buildCategoryTiles,
  categoryBars,
  comparedLabel,
  describeTile,
  labelsFit,
  rowsFor,
  splitTiles,
} from './category.helpers';

// Dados inventados. Outubro a dezembro, com dezembro escolhido e em andamento.
const category = (name: string, userId: string | null = null): Category => ({
  id: name,
  name,
  userId,
  isGlobal: userId === null,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
});

const listed = (...names: string[]): Category[] => names.map((name) => category(name));

const spent = (amounts: Record<string, number>) =>
  Object.entries(amounts).map(([id, amount]) => historyCategory(id, amount));

const average = (categoryId: string, amount: number, averageAmount: number | null) => ({
  categoryId,
  name: categoryId,
  amount,
  share: 10,
  averageAmount,
  deltaPct: averageAmount ? ((amount - averageAmount) / averageAmount) * 100 : null,
  signal: 'stable' as const,
});

const insightsOf = (extra: Partial<FinancialInsights> = {}): FinancialInsights => ({
  period: {
    id: 'p12',
    startDate: '2026-12-05T03:00:00.000Z',
    endDate: '2027-01-05T03:00:00.000Z',
    label: 'Período 12',
    isOpen: true,
  },
  spending: {
    income: 0,
    expense: 0,
    upcomingExpense: 0,
    projectedExpense: 0,
    averageExpense: null,
    deltaPct: null,
    signal: 'stable',
    periodsCompared: 2,
    samePoint: null,
  },
  history: [
    historyItem(10),
    historyItem(11),
    historyItem(12, { isSelected: true, comparable: false, isOpen: true }),
  ],
  categories: [],
  zeroedCategories: [],
  ...extra,
});

const withSpending = (
  months: Record<string, number>[],
  extra: Partial<FinancialInsights> = {}
): FinancialInsights =>
  insightsOf({
    history: months.map((amounts, index) =>
      historyItem(10 + index, {
        isSelected: index === 2,
        comparable: index !== 2,
        categories: spent(amounts),
      })
    ),
    ...extra,
  });

const flowOf = (periodId: string, rows: [string, number, string?][]): IPeriodFlow => {
  const flow: MoneyFlow = {
    periodId,
    accounts: [],
    income: rows.map(([categoryId, amount, accountId]) => ({
      accountId: accountId || 'a1',
      categoryId,
      name: categoryId,
      amount,
      count: 1,
    })),
    expenses: [],
    transfers: [],
    billPayments: [],
  };
  return { periodId, flow };
};

const missing = (periodId: string): IPeriodFlow => ({ periodId, flow: null });

const emptyFlows = [flowOf('p10', []), flowOf('p11', []), flowOf('p12', [])];

const salaryFlows = [
  flowOf('p10', [['Salário', 700000]]),
  flowOf('p11', [['Salário', 740000]]),
  flowOf('p12', [['Salário', 756000]]),
];

const tileOf = (tiles: ICategoryTile[], id: string) => {
  const found = tiles.find((tile) => tile.id === id);
  if (!found) throw new Error(`sem bloco ${id}`);
  return found;
};

// O Intl separa o "R$" com espaço não separável.
const spoken = (tile: ICategoryTile) => describeTile(tile).replace(/\u00a0/g, ' ');

const tile = (extra: Partial<ICategoryTile> = {}): ICategoryTile => ({
  id: 't1',
  name: 'Alimentação',
  isOwn: false,
  kind: 'expense',
  amount: 184000,
  otherAmount: 0,
  average: 165766,
  deltaPct: 11,
  columns: [],
  ...extra,
});

const columns = (...amounts: (number | null)[]) =>
  amounts.map((amount, index) => ({
    periodId: `p${index}`,
    month: 'outubro',
    amount,
    isSelected: false,
  }));

describe('buildCategoryTiles', () => {
  it('orders expenses, income, still and never used', () => {
    const insights = withSpending(
      [{ Contas: 100, Saúde: 500, Emergências: 900 }, {}, { Contas: 200, Lazer: 800 }],
      { categories: [average('Lazer', 800, null), average('Contas', 200, 100)] }
    );
    const flows = [
      flowOf('p10', [['Salário', 5000]]),
      flowOf('p11', []),
      flowOf('p12', [
        ['Salário', 12000],
        ['Freelance', 9000],
      ]),
    ];
    const names = ['Vestuário', 'Saúde', 'Salário', 'Presentes', 'Lazer', 'Freelance'];

    const tiles = buildCategoryTiles({
      categories: listed(...names, 'Emergências', 'Contas'),
      insights: {
        ...insights,
        zeroedCategories: [
          { categoryId: 'Saúde', name: 'Saúde', averageAmount: 400 },
          { categoryId: 'Emergências', name: 'Emergências', averageAmount: 100 },
        ],
      },
      flows,
    });

    expect(tiles.map((item) => item.id)).toEqual([
      'Lazer',
      'Contas',
      'Salário',
      'Freelance',
      'Saúde',
      'Emergências',
      'Presentes',
      'Vestuário',
    ]);
  });

  it('breaks a tie by name', () => {
    const tiles = buildCategoryTiles({
      categories: listed('Saúde', 'Contas'),
      insights: withSpending([{}, {}, { Saúde: 100, Contas: 100 }], {
        categories: [average('Saúde', 100, null), average('Contas', 100, null)],
      }),
      flows: emptyFlows,
    });

    expect(tiles.map((item) => item.id)).toEqual(['Contas', 'Saúde']);
  });

  it('takes the average and delta of an expense from the API', () => {
    const tiles = buildCategoryTiles({
      categories: [category('Lazer'), category('Academia', 'u1')],
      insights: withSpending([{ Lazer: 40000 }, { Lazer: 60000 }, { Lazer: 61000 }], {
        categories: [{ ...average('Lazer', 61000, 50000), deltaPct: 22 }],
      }),
      flows: emptyFlows,
    });

    expect(tileOf(tiles, 'Lazer')).toEqual({
      id: 'Lazer',
      name: 'Lazer',
      isOwn: false,
      kind: 'expense',
      amount: 61000,
      otherAmount: 0,
      average: 50000,
      deltaPct: 22,
      columns: [
        { periodId: 'p10', month: 'outubro', amount: 40000, isSelected: false },
        { periodId: 'p11', month: 'novembro', amount: 60000, isSelected: false },
        { periodId: 'p12', month: 'dezembro', amount: 61000, isSelected: true },
      ],
    });
    expect(tileOf(tiles, 'Academia').isOwn).toBe(true);
  });

  it('keeps the average of a still expense without a delta, and treats zero as none', () => {
    const tiles = buildCategoryTiles({
      categories: listed('Saúde', 'Lazer'),
      insights: withSpending([{ Saúde: 100 }, {}, { Lazer: 900 }], {
        categories: [average('Lazer', 900, 0)],
        zeroedCategories: [{ categoryId: 'Saúde', name: 'Saúde', averageAmount: 50 }],
      }),
      flows: emptyFlows,
    });

    expect(tileOf(tiles, 'Saúde')).toMatchObject({ amount: 0, average: 50, deltaPct: null });
    expect(tileOf(tiles, 'Lazer')).toMatchObject({ average: null, deltaPct: null });
  });

  it('sums income across accounts', () => {
    const tiles = buildCategoryTiles({
      categories: listed('Freelance'),
      insights: insightsOf(),
      flows: [
        flowOf('p10', []),
        flowOf('p11', []),
        flowOf('p12', [
          ['Freelance', 30000, 'a1'],
          ['Freelance', 12000, 'a2'],
        ]),
      ],
    });

    expect(tiles[0]).toMatchObject({ kind: 'income', amount: 42000 });
  });

  it('shows the other side of the period', () => {
    const tiles = buildCategoryTiles({
      categories: listed('Pessoas', 'Recebido'),
      insights: withSpending([{ Pessoas: 9000 }, {}, { Pessoas: 500, Recebido: 700 }], {
        categories: [average('Pessoas', 500, null), average('Recebido', 700, null)],
      }),
      flows: [
        flowOf('p10', []),
        flowOf('p11', []),
        flowOf('p12', [
          ['Pessoas', 120],
          ['Recebido', 8000],
        ]),
      ],
    });

    expect(tileOf(tiles, 'Pessoas')).toMatchObject({ kind: 'expense', otherAmount: 120 });
    expect(tileOf(tiles, 'Recebido')).toMatchObject({ kind: 'income', otherAmount: 700 });
  });

  it('averages income over the comparable periods before the selected one', () => {
    const insights = insightsOf({
      history: [
        historyItem(9, { comparable: false }),
        historyItem(10),
        historyItem(11),
        historyItem(12, { isSelected: true }),
        { ...historyItem(11), periodId: 'later', startDate: '2027-01-05T03:00:00.000Z' },
      ],
    });
    const flows = [
      flowOf('p9', [['Salário', 100]]),
      ...salaryFlows,
      flowOf('later', [['Salário', 100]]),
    ];

    const [salary] = buildCategoryTiles({ categories: listed('Salário'), insights, flows });

    expect(salary).toMatchObject({ kind: 'income', amount: 756000, average: 720000 });
    expect(salary.deltaPct).toBeCloseTo(5);
  });

  it('gives no income average or delta without a comparable period or movement', () => {
    const first = insightsOf({ history: [historyItem(12, { isSelected: true })] });
    const [alone] = buildCategoryTiles({
      categories: listed('Salário'),
      insights: first,
      flows: [flowOf('p12', [['Salário', 100]])],
    });
    const [still] = buildCategoryTiles({
      categories: listed('Salário'),
      insights: insightsOf(),
      flows: [salaryFlows[0], salaryFlows[1], flowOf('p12', [])],
    });

    expect(alone).toMatchObject({ average: null, deltaPct: null });
    expect(still).toMatchObject({ amount: 0, average: 720000, deltaPct: null });
  });

  it('gives no income average when one of those flows is missing', () => {
    const [salary] = buildCategoryTiles({
      categories: listed('Salário'),
      insights: insightsOf(),
      flows: [missing('p10'), salaryFlows[1], salaryFlows[2]],
    });

    expect(salary).toMatchObject({ amount: 756000, average: null, deltaPct: null });
    expect(salary.columns.map((column) => column.amount)).toEqual([null, 740000, 756000]);
  });

  it('has no income value while the flow of the selected period is missing', () => {
    const [salary] = buildCategoryTiles({
      categories: listed('Salário'),
      insights: insightsOf(),
      flows: [salaryFlows[0], salaryFlows[1], missing('p12')],
    });

    expect(salary).toMatchObject({ kind: 'income', amount: null, deltaPct: null });
  });

  it.each([
    ['every flow', [missing('p10'), missing('p11'), missing('p12')]],
    ['one flow', [flowOf('p10', []), flowOf('p11', []), missing('p12')]],
    ['no flow at all', []],
  ])('keeps an income category unknown while the flows load: %s', (_, flows) => {
    const [salary] = buildCategoryTiles({
      categories: listed('Salário'),
      insights: insightsOf(),
      flows,
    });

    expect(salary).toMatchObject({ kind: 'unknown', amount: null, average: null });
    expect(spoken(salary)).toBe('Salário: valor indisponível. Ver detalhe');
  });

  it('marks a category with no history as unused only with every flow loaded', () => {
    const [gifts] = buildCategoryTiles({
      categories: listed('Presentes'),
      insights: insightsOf(),
      flows: emptyFlows,
    });

    expect(gifts).toMatchObject({ kind: 'unused', amount: 0, average: null, otherAmount: 0 });
    expect(gifts.columns.map((column) => column.amount)).toEqual([0, 0, 0]);
  });

  it.each([
    ['nets to zero', 100, -100],
    ['is only a refund', -100, 0],
  ])('keeps as an expense a category whose history %s', (_, first, second) => {
    const [leisure] = buildCategoryTiles({
      categories: listed('Lazer'),
      insights: withSpending([{ Lazer: first }, { Lazer: second }, {}]),
      flows: emptyFlows,
    });

    expect(leisure).toMatchObject({ kind: 'expense', amount: 0 });
    expect(leisure.columns.map((column) => column.amount)).toEqual([first, second, 0]);
  });

  it('does not make an expense tile wait for the flows', () => {
    const [leisure] = buildCategoryTiles({
      categories: listed('Lazer'),
      insights: withSpending([{ Lazer: 500 }, {}, {}]),
      flows: [missing('p10'), missing('p11'), missing('p12')],
    });

    expect(leisure).toMatchObject({ kind: 'expense', amount: 0 });
  });

  it('ignores card-unposted and hidden ids', () => {
    const tiles = buildCategoryTiles({
      categories: listed('Contas'),
      insights: withSpending([{}, {}, { 'card-unposted': 900, Oculta: 500, Contas: 100 }], {
        categories: [average('card-unposted', 900, null), average('Oculta', 500, null)],
        zeroedCategories: [{ categoryId: 'Outra', name: 'Outra', averageAmount: 10 }],
      }),
      flows: [flowOf('p10', [['Oculta', 10]]), flowOf('p11', []), flowOf('p12', [])],
    });

    expect(tiles.map((item) => item.id)).toEqual(['Contas']);
  });

  it('lists every category by name without values', () => {
    const tiles = buildCategoryTiles({
      categories: listed('Saúde', 'Alimentação', 'Contas'),
      insights: null,
      flows: [],
    });

    expect(tiles.map((item) => item.name)).toEqual(['Alimentação', 'Contas', 'Saúde']);
    expect(tiles[0]).toMatchObject({
      kind: 'unknown',
      amount: null,
      average: null,
      deltaPct: null,
      columns: [],
    });
  });
});

describe('categoryBars', () => {
  it('scales the bars including the average', () => {
    const bars = categoryBars(tile({ columns: columns(5000, 100, 0, null), average: 10000 }));

    expect(bars).toEqual({ heights: [50, 8, 4, 4], averageLine: 100 });
  });

  it('has no average line without an average', () => {
    expect(categoryBars(tile({ columns: columns(200, 100), average: null }))).toEqual({
      heights: [100, 50],
      averageLine: null,
    });
    expect(categoryBars(tile({ columns: columns(0, 0), average: null }))).toEqual({
      heights: [4, 4],
      averageLine: null,
    });
  });
});

describe('describeTile', () => {
  it.each([
    [{}, 'Alimentação: gasto de R$ 1.840,00, 11% acima da média. Ver detalhe'],
    [
      { name: 'Salário', kind: 'income' as const, amount: 756000, deltaPct: 5 },
      'Salário: entrou R$ 7.560,00, 5% acima da média. Ver detalhe',
    ],
    [{ deltaPct: -7 }, 'Alimentação: gasto de R$ 1.840,00, 7% abaixo da média. Ver detalhe'],
    [{ deltaPct: 0.4 }, 'Alimentação: gasto de R$ 1.840,00, na média. Ver detalhe'],
    [{ deltaPct: null, average: null }, 'Alimentação: gasto de R$ 1.840,00. Ver detalhe'],
    [
      { name: 'Emergências', amount: 0, average: 15200, deltaPct: null },
      'Emergências: sem movimento, média de R$ 152,00. Ver detalhe',
    ],
    [
      { name: 'Emergências', amount: 0, average: null, deltaPct: null },
      'Emergências: sem movimento. Ver detalhe',
    ],
    [
      { name: 'Presentes', kind: 'unused' as const, amount: 0, average: null, deltaPct: null },
      'Presentes: nunca usada. Ver detalhe',
    ],
    [
      { name: 'Academia', isOwn: true },
      'Academia, sua: gasto de R$ 1.840,00, 11% acima da média. Ver detalhe',
    ],
    [
      { name: 'Lazer', kind: 'unknown' as const, amount: null, average: null, deltaPct: null },
      'Lazer: valor indisponível. Ver detalhe',
    ],
    [
      { name: 'Salário', kind: 'income' as const, amount: null, deltaPct: null },
      'Salário: valor indisponível. Ver detalhe',
    ],
  ])('says %o', (extra, expected) => {
    expect(spoken(tile(extra))).toBe(expected);
  });
});

describe('comparedLabel', () => {
  const summary = (compared: number, isOpen: boolean) => ({
    spent: 100,
    earned: 100,
    compared,
    isOpen,
  });

  it.each([
    [0, false, 'sem período para comparar'],
    [0, true, 'sem período para comparar · parcial até hoje'],
    [1, false, 'vs. média de 1 período'],
    [1, true, 'vs. média de 1 período · parcial até hoje'],
    [5, false, 'vs. média de 5 períodos'],
    [5, true, 'vs. média de 5 períodos · parcial até hoje'],
  ])('compared %i, open %s', (compared, isOpen, expected) => {
    expect(comparedLabel(summary(compared, isOpen))).toBe(expected);
  });

  it('says the values are unavailable without a summary', () => {
    expect(comparedLabel(null)).toBe('Valores indisponíveis');
  });
});

describe('splitTiles', () => {
  const still = { amount: 0, deltaPct: null };

  it('gives a card to what moved and leaves the rest on the shelf, keeping the order', () => {
    const tiles = [
      tile({ id: 'spent' }),
      tile({ id: 'refunded', amount: -5000 }),
      tile({ id: 'earned', kind: 'income', amount: 700 }),
      tile({ id: 'coming', kind: 'income', amount: null }),
      tile({ id: 'still', ...still }),
      tile({ id: 'still-income', kind: 'income', ...still }),
      tile({ id: 'unused', kind: 'unused', ...still }),
      tile({ id: 'unknown', kind: 'unknown', amount: null }),
    ];

    const { cards, shelf } = splitTiles(tiles);

    expect(cards.map(({ id }) => id)).toEqual(['spent', 'refunded', 'earned', 'coming']);
    expect(shelf.map(({ id }) => id)).toEqual(['still', 'still-income', 'unused', 'unknown']);
  });

  it('puts every category on the shelf when the values failed', () => {
    const tiles = buildCategoryTiles({
      categories: listed('Saúde', 'Contas'),
      insights: null,
      flows: [],
    });

    expect(splitTiles(tiles)).toEqual({ cards: [], shelf: tiles });
  });
});

describe('rowsFor', () => {
  it.each([
    [0, 4, 0],
    [1, 4, 1],
    [4, 4, 1],
    [5, 4, 2],
    [14, 5, 3],
    [7, 2, 4],
  ])('puts %i cards in %i columns on %i rows', (count, columns, rows) => {
    expect(rowsFor(count, columns)).toBe(rows);
  });
});

describe('labelsFit', () => {
  const short = ['1,9 mil', '850', '2 mil'];

  it('shows the values when the longest one fits its column', () => {
    expect(labelsFit(short, 240)).toBe(true);
  });

  it('hides them all when a single one does not fit', () => {
    expect(labelsFit([...short.slice(1), '123,4 mil'], 190)).toBe(false);
    expect(labelsFit(short.slice(1), 190)).toBe(true);
  });

  it('hides six five-digit values on a narrow card', () => {
    expect(labelsFit(Array(6).fill('12,3 mil'), 238)).toBe(false);
  });

  it('has no room before the box is measured', () => {
    expect(labelsFit(short, 0)).toBe(false);
  });
});
