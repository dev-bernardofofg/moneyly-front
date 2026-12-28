import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { describe, expect, it } from 'vitest';
import { OTHERS_COLOR, SERIES_COLORS } from './insights.constant';
import { historyCategory, historyItem, panelInsights } from './insights.fixtures';
import {
  categoryChanges,
  categoryComparison,
  changeList,
  isStableChange,
  totalChange,
} from './panel-comparison.helpers';
import { buildRiver } from './river.helpers';

const riverOf = (insights: FinancialInsights) =>
  buildRiver({ insights, maxPeriods: 6, firstPeriodId: null });

const samePoint = (expenseDeltaPct: number | null) => ({
  through: '2026-12-09T15:00:00.000Z',
  incomeDeltaPct: null,
  expenseDeltaPct,
});

const open = { isOpen: true, comparable: false };

describe('totalChange', () => {
  it('compares a closed period with the only comparable one by its name', () => {
    expect(totalChange(panelInsights())).toEqual({
      kind: 'average',
      delta: 10000,
      pill: { direction: 'up', tone: 'bad', text: '11% vs. outubro' },
      note: '',
    });
  });

  it('is good news when it fell, and "normal" is the name with two or more', () => {
    const insights = panelInsights({
      selected: { expense: 45000, projectedExpense: 45000 },
      spending: {
        projectedExpense: 45000,
        deltaPct: -50,
        signal: 'down',
        periodsCompared: 2,
      },
    });

    expect(totalChange(insights)).toMatchObject({
      delta: -45000,
      pill: { direction: 'down', tone: 'good', text: '50% vs. normal' },
    });
  });

  it('says "normal" when the only comparable period is outside the history', () => {
    const insights = panelInsights();
    insights.history[0].comparable = false;

    expect(totalChange(insights).pill?.text).toBe('11% vs. normal');
  });

  it('has no pill for a stable variation', () => {
    const insights = panelInsights({ spending: { deltaPct: 4, signal: 'stable' } });

    expect(totalChange(insights)).toMatchObject({ pill: null, note: '= normal' });
  });

  it('calls "novo" a spending with nothing before it', () => {
    const insights = panelInsights({
      spending: { averageExpense: 0, deltaPct: null, signal: 'stable' },
    });

    expect(totalChange(insights)).toMatchObject({ delta: 100000, pill: null, note: 'novo' });
  });

  it.each([
    ['dados até 30/11', { dataThrough: '2026-11-30T15:00:00.000Z', comparable: false }, 1],
    ['período incompleto', { comparable: false }, 0],
    ['primeiro período completo', {}, 0],
  ])('does not compare and says "%s"', (note, selected, periodsCompared) => {
    const insights = panelInsights({ selected, spending: { periodsCompared } });

    expect(totalChange(insights)).toEqual({ kind: 'none', delta: null, pill: null, note });
  });

  it('compares an open period at the same point, with the cut written', () => {
    const insights = panelInsights({
      selected: open,
      spending: { samePoint: samePoint(-20) },
    });

    expect(totalChange(insights)).toEqual({
      kind: 'samePoint',
      delta: null,
      pill: { direction: 'down', tone: 'good', text: '20%' },
      note: 'até 09/12',
    });
  });

  it.each([
    [4, '= normal, até 09/12'],
    [null, 'novo, até 09/12'],
  ])('has no pill at the same point for %s', (pct, note) => {
    const insights = panelInsights({ selected: open, spending: { samePoint: samePoint(pct) } });

    expect(totalChange(insights)).toMatchObject({ kind: 'samePoint', pill: null, note });
  });

  it('waits when the open period has no same point', () => {
    expect(totalChange(panelInsights({ selected: open }))).toEqual({
      kind: 'none',
      delta: null,
      pill: null,
      note: 'em andamento',
    });
  });
});

describe('categoryChanges', () => {
  it('includes the category that zeroed and sorts by the largest difference', () => {
    const insights = panelInsights();
    const changes = categoryChanges(insights, riverOf(insights));

    expect(changes.map(({ name, amount, delta }) => [name, amount, delta])).toEqual([
      ['Alimentação', 90000, 50000],
      ['Lazer', 0, -20000],
      ['Transporte', 10000, -20000],
    ]);
    expect(changes[0].color).toBe(SERIES_COLORS[0]);
  });

  it('divides what zeroed by the compared periods it can see, skipping what does not count', () => {
    const insights = panelInsights({ spending: { periodsCompared: 3 } });
    insights.history.unshift(
      historyItem(9, {
        comparable: false,
        categories: [historyCategory('fun', 90000, { name: 'Lazer' })],
      })
    );

    const fun = categoryChanges(insights, riverOf(insights)).find((item) => item.name === 'Lazer');

    expect(fun?.delta).toBe(-20000);
  });

  it('matches the total when a compared period is older than the window', () => {
    // Oito períodos, p7 escolhido: a janela vai de p3 a p8 e a média, de p2 a p6.
    const fun = [historyCategory('fun', 10000, { name: 'Lazer' })];
    const history = [3, 4, 5, 6].map((month) => historyItem(month, { categories: fun }));
    history.push(historyItem(7, { isSelected: true }));
    history.push(historyItem(8, { isOpen: true, comparable: false }));
    const base = panelInsights();
    const insights = {
      ...base,
      history,
      categories: [],
      spending: {
        ...base.spending,
        expense: 0,
        projectedExpense: 0,
        averageExpense: 10000,
        deltaPct: -100,
        periodsCompared: 5,
      },
    };

    expect(totalChange(insights).delta).toBe(-10000);
    expect(categoryChanges(insights, riverOf(insights))[0].delta).toBe(-10000);
  });

  it('has no difference and sorts by amount without comparison', () => {
    const insights = panelInsights({ selected: open });

    expect(
      categoryChanges(insights, riverOf(insights)).map(({ name, delta }) => [name, delta])
    ).toEqual([
      ['Alimentação', null],
      ['Transporte', null],
    ]);
  });

  it('names what is not detailed', () => {
    const november = [historyCategory('card-unposted', 99000, { name: 'Outro nome' })];
    const insights = panelInsights({ selected: open, november });

    expect(categoryChanges(insights, riverOf(insights))[0]).toMatchObject({
      name: 'Não detalhado',
      color: OTHERS_COLOR,
    });
  });
});

const many = (length: number) =>
  Array.from({ length }, (_, index) => historyCategory(`c${index}`, 9000 - index * 100));

const listOf = (november: ReturnType<typeof many>, selected?: typeof open) => {
  const insights = panelInsights({ selected, november, october: [] });
  return changeList(insights, riverOf(insights));
};

describe('changeList', () => {
  it('sums what does not fit after eight rows, without comparison', () => {
    const { rows, rest } = listOf(many(11), open);

    expect(rows).toHaveLength(8);
    expect(rest).toEqual({ count: 3, amount: 8200 + 8100 + 8000 });
  });

  it('shows the ninth category itself when it is the only one left', () => {
    const { rows, rest } = listOf(many(9), open);

    expect(rows).toHaveLength(9);
    expect(rest).toBeNull();
  });

  it('keeps eight and no closing row with comparison', () => {
    const { rows, rest } = listOf(many(11));

    expect(rows).toHaveLength(8);
    expect(rest).toBeNull();
  });
});

const negativeAverage = () => {
  const insights = panelInsights({
    november: [historyCategory('food', 10000, { name: 'Alimentação' })],
    october: [historyCategory('fun', -3000, { name: 'Lazer' })],
  });
  insights.categories[0].averageAmount = -5000;
  return insights;
};

describe('negative average', () => {
  it('counts as zero: "novo" in the category and the whole amount in the row', () => {
    const insights = negativeAverage();
    const river = riverOf(insights);

    expect(categoryComparison(insights, 'food')).toMatchObject({ pill: null, note: 'novo' });
    expect(categoryChanges(insights, river).map(({ name, delta }) => [name, delta])).toEqual([
      ['Alimentação', 10000],
    ]);
  });
});

describe('10% floor', () => {
  // 9,96% arredonda para 10,0%: a linha do resumo e a categoria têm que dizer o mesmo.
  it('agrees between the summary row and the category view', () => {
    const insights = panelInsights({
      october: [historyCategory('food', 100000, { name: 'Alimentação' })],
      november: [historyCategory('food', 109960, { name: 'Alimentação' })],
    });
    const [change] = categoryChanges(insights, riverOf(insights));

    expect(categoryComparison(insights, 'food').note).toBe('');
    expect(isStableChange(change)).toBe(false);
  });
});
