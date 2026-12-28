import type { IHistoryItem, IRiverSeries } from '@/types/routes-insights.type';
import { describe, expect, it } from 'vitest';
import { OTHERS_ID, UNDETAILED_ID } from '@/constants/insights.constant';
import { UPCOMING_ID } from './insights.constant';
import { historyCategory, historyItem, insightsWith } from './insights.fixtures';
import { buildRiver, seriesOf } from './river.helpers';

const ids = (items: Pick<IRiverSeries, 'id'>[]) => items.map((item) => item.id);

// Sete categorias, da maior (a) para a menor (g).
const seven = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, index) =>
  historyCategory(id, 7000 - index * 1000)
);

const months = (count: number, selected: number) =>
  Array.from({ length: count }, (_, index) =>
    historyItem(index + 1, { isSelected: index + 1 === selected })
  );

const riverOf = (history: IHistoryItem[], maxPeriods = 6, firstPeriodId: string | null = null) =>
  buildRiver({ insights: insightsWith(history), maxPeriods, firstPeriodId });

describe('buildRiver', () => {
  it('keeps the 6 largest categories with the series colors in order and folds the rest', () => {
    const river = riverOf(
      [historyItem(10, { categories: [...seven].reverse(), isSelected: true })],
      6
    );

    expect(ids(river.series)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', OTHERS_ID]);
    expect(river.series.map((series) => series.color)).toEqual([
      'var(--series-1)',
      'var(--series-2)',
      'var(--series-3)',
      'var(--series-4)',
      'var(--series-5)',
      'var(--series-6)',
      'hsl(var(--muted-foreground))',
    ]);
    expect(river.series[0]).toMatchObject({ name: 'Categoria a', categoryIds: ['a'] });
    expect(river.series[6]).toMatchObject({
      name: 'Demais',
      amounts: [1000],
      categoryIds: ['g'],
    });
  });

  it('has no "Demais" when nothing is left over', () => {
    const river = riverOf(
      [historyItem(10, { categories: seven.slice(0, 6), isSelected: true })],
      6
    );

    expect(ids(river.series)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('sums every folded category in "Demais", period by period', () => {
    const eighth = historyCategory('h', 500);
    const history = [
      historyItem(9, { categories: [historyCategory('g', 300), eighth] }),
      historyItem(10, { categories: [...seven, eighth], isSelected: true }),
    ];

    const others = riverOf(history).series[6];

    expect(others.categoryIds).toEqual(['g', 'h']);
    expect(others.amounts).toEqual([800, 1500]);
  });

  it('breaks a tie by id, whatever order the categories arrive in', () => {
    const categories = ['c', 'a', 'b'].map((id) => historyCategory(id, 100));

    const river = riverOf([historyItem(10, { categories, isSelected: true })]);

    expect(ids(river.series)).toEqual(['a', 'b', 'c']);
  });

  it('ranks by the sum of the periods in sight, and gives 0 where there is nothing', () => {
    const history = [
      historyItem(8, { categories: [historyCategory('old', 90000)] }),
      historyItem(9, { categories: [historyCategory('a', 100), historyCategory('b', 500)] }),
      historyItem(10, { categories: [historyCategory('a', 600)], isSelected: true }),
    ];

    const river = riverOf(history, 2);

    expect(ids(river.series)).toEqual(['a', 'b']);
    expect(river.series.map((series) => series.amounts)).toEqual([
      [100, 600],
      [500, 0],
    ]);
  });

  it('shows the last periods while the selected one is among them', () => {
    const river = riverOf(months(6, 4), 3);

    expect(ids(river.periods)).toEqual(['p4', 'p5', 'p6']);
  });

  it('ends at the selected period when it is older than those', () => {
    const river = riverOf(months(6, 3), 3);

    expect(ids(river.periods)).toEqual(['p1', 'p2', 'p3']);
  });

  it('keeps the columns full when the selected period is one of the first', () => {
    const river = riverOf(months(6, 1), 3);

    expect(ids(river.periods)).toEqual(['p1', 'p2', 'p3']);
  });

  it('does not move the columns when another visible period is tapped', () => {
    expect(ids(riverOf(months(4, 1), 3).periods)).toEqual(['p1', 'p2', 'p3']);
    expect(ids(riverOf(months(4, 2), 3, 'p1').periods)).toEqual(['p1', 'p2', 'p3']);
    expect(ids(riverOf(months(5, 3), 3, 'p1').periods)).toEqual(['p1', 'p2', 'p3']);
  });

  it('leaves the first column when the chosen period is outside its window', () => {
    expect(ids(riverOf(months(5, 5), 3, 'p1').periods)).toEqual(['p3', 'p4', 'p5']);
  });

  it('ignores a first column that is not in the history', () => {
    expect(ids(riverOf(months(5, 4), 3, 'unknown').periods)).toEqual(['p3', 'p4', 'p5']);
  });

  it('fills from the older side when the first column leaves too few periods', () => {
    expect(ids(riverOf(months(6, 5), 3, 'p5').periods)).toEqual(['p4', 'p5', 'p6']);
  });

  it('shows every period when they all fit', () => {
    const river = riverOf(months(2, 2), 6);

    expect(ids(river.periods)).toEqual(['p1', 'p2']);
  });

  it('keeps "Não detalhado" apart, out of the series, the 6 largest and "Demais"', () => {
    const unposted = historyCategory('card-unposted', 90000, { name: 'Não detalhado' });
    const history = [
      historyItem(9),
      historyItem(10, { categories: [unposted, ...seven], isSelected: true }),
    ];

    const river = riverOf(history, 6);

    expect(river.undetailed).toEqual([0, 90000]);
    expect(ids(river.series)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', OTHERS_ID]);
    expect(river.series[6].categoryIds).toEqual(['g']);
  });

  it('has the upcoming bills only in the open period', () => {
    const history = [
      historyItem(9, { expense: 1000, projectedExpense: 4000 }),
      historyItem(10, { expense: 1000, projectedExpense: 4000, isOpen: true, isSelected: true }),
    ];

    const river = riverOf(history, 6);

    expect(river.upcoming).toEqual([0, 3000]);
    expect(river.periods.map((period) => period.total)).toEqual([1000, 1000]);
  });

  it('never gives a negative or NaN value in a period with only refunds', () => {
    const history = [
      historyItem(9, { categories: [historyCategory('a', 1000)] }),
      historyItem(10, { expense: -5000, projectedExpense: -5000, isOpen: true, isSelected: true }),
    ];

    const river = riverOf(history, 6);

    expect(river.periods[1].total).toBe(0);
    expect(river.upcoming).toEqual([0, 0]);
    expect(river.undetailed).toEqual([0, 0]);
    expect(river.series[0].amounts).toEqual([1000, 0]);
  });

  it('names each period after the month it starts in, in São Paulo', () => {
    const history = [
      historyItem(10, { startDate: '2026-11-01T02:00:00.000Z', isSelected: true }),
      historyItem(11),
    ];

    const river = riverOf(history, 6);

    expect(river.periods.map((period) => period.name)).toEqual(['outubro', 'novembro']);
  });

  it('says why a period is not a full one', () => {
    const history = [
      historyItem(7, { comparable: false }),
      historyItem(8, { comparable: false, dataThrough: '2026-08-20T15:00:00.000Z' }),
      historyItem(9),
      historyItem(10, {
        isOpen: true,
        comparable: false,
        dataThrough: '2026-10-20T15:00:00.000Z',
        isSelected: true,
      }),
    ];

    const river = riverOf(history, 6);

    expect(river.periods.map((period) => period.status)).toEqual(['partial', 'late', null, 'open']);
    expect(river.periods.map((period) => period.isOpen)).toEqual([false, false, false, true]);
  });

  it('keeps the statement date of a late period, and null in the others', () => {
    const history = [
      historyItem(9, { dataThrough: '2026-09-30T15:00:00.000Z' }),
      historyItem(10, { isSelected: true }),
    ];

    const river = riverOf(history, 6);

    expect(river.periods.map((period) => period.dataThrough)).toEqual([
      '2026-09-30T15:00:00.000Z',
      null,
    ]);
  });
});

describe('seriesOf', () => {
  const river = riverOf(
    [
      historyItem(10, {
        categories: [historyCategory('card-unposted', 500), ...seven],
        isSelected: true,
      }),
    ],
    6
  );

  it('finds the series of a category', () => {
    expect(seriesOf(river, 'b')?.id).toBe('b');
  });

  it('gives "Demais" for a folded category and for its own id', () => {
    expect(seriesOf(river, 'g')?.id).toBe(OTHERS_ID);
    expect(seriesOf(river, OTHERS_ID)?.id).toBe(OTHERS_ID);
  });

  it('gives null for an id in no series', () => {
    expect(seriesOf(river, 'unknown')).toBeNull();
    expect(seriesOf(river, UNDETAILED_ID)).toBeNull();
    expect(seriesOf(river, UPCOMING_ID)).toBeNull();
  });
});
