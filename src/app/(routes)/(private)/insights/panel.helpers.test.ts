import { describe, expect, it } from 'vitest';
import { OTHERS_COLOR, SERIES_COLORS } from './insights.constant';
import { historyCategory, historyItem, insightsWith, panelInsights } from './insights.fixtures';
import {
  categoryChanges,
  categoryDetail,
  panelView,
  refundOf,
  totalChange,
  undetailedCards,
} from './panel.helpers';
import { buildRiver } from './river.helpers';
import type { CardBills } from '@/api/generated/types/CardBills';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';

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

  it('divides what zeroed by the periods compared, skipping the ones that do not count', () => {
    const insights = panelInsights({ spending: { periodsCompared: 3 } });
    insights.history.unshift(
      historyItem(9, {
        comparable: false,
        categories: [historyCategory('fun', 90000, { name: 'Lazer' })],
      })
    );

    const fun = categoryChanges(insights, riverOf(insights)).find((item) => item.name === 'Lazer');

    expect(fun?.delta).toBe(-6667);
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

  it('keeps the first eight and names what is not detailed', () => {
    const many = Array.from({ length: 9 }, (_, index) =>
      historyCategory(`c${index}`, 9000 - index * 100)
    );
    const insights = panelInsights({
      selected: open,
      november: [historyCategory('card-unposted', 99000, { name: 'Outro nome' }), ...many],
    });
    const changes = categoryChanges(insights, riverOf(insights));

    expect(changes).toHaveLength(8);
    expect(changes[0]).toMatchObject({ name: 'Não detalhado', color: OTHERS_COLOR });
    expect(changes[7].color).toBe(OTHERS_COLOR);
  });
});

describe('panelView', () => {
  const insights = panelInsights();
  const river = riverOf(insights);

  it.each([
    [null, 'summary', null],
    ['lixo', 'summary', null],
    ['others', 'summary', null],
    ['undetailed', 'summary', null],
    ['food', 'category', 'food'],
    ['fun', 'category', 'fun'],
  ])('opens %s as %s', (categoryId, kind, id) => {
    expect(panelView({ insights, river, categoryId })).toEqual({ kind, id });
  });

  it('reads the back id of what is not detailed', () => {
    const withUnposted = panelInsights({
      november: [historyCategory('card-unposted', 5000)],
    });

    expect(
      panelView({
        insights: withUnposted,
        river: riverOf(withUnposted),
        categoryId: 'card-unposted',
      })
    ).toEqual({ kind: 'undetailed', id: 'undetailed' });
  });
});

describe('refundOf', () => {
  it('is what the categories add above the total', () => {
    const item = historyItem(11, {
      isSelected: true,
      categories: [historyCategory('food', 12000)],
    });

    expect(refundOf(insightsWith([item]))).toBe(0);
    expect(refundOf({ ...insightsWith([item]), spending: panelSpending(10000) })).toBe(2000);
  });
});

const panelSpending = (expense: number) => ({ ...insightsWith([]).spending, expense });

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

    expect(categoryDetail({ insights, river }, 'food')).toMatchObject({ pill: null, note: 'novo' });
    expect(categoryChanges(insights, river).map(({ name, delta }) => [name, delta])).toEqual([
      ['Alimentação', 10000],
    ]);
  });
});

const cardBill = (accountId: string, total: number, closingDate: string) => ({
  accountId,
  name: accountId,
  total,
  closingDate,
  categories: [],
});

describe('undetailedCards', () => {
  const { period } = panelInsights();
  const cardsOf = (total: number, ...bills: ReturnType<typeof cardBill>[]) =>
    undetailedCards(bills as unknown as CardBills['bills'], { period, total });

  it('keeps a bill closing on the first day and drops one closing on the end day', () => {
    const first = cardBill('a', 5000, period.startDate);
    const after = cardBill('b', 7000, period.endDate);

    expect(cardsOf(5000, first, after)).toEqual([{ accountId: 'a', name: 'a', amount: 5000 }]);
  });

  it('joins two bills of the same card', () => {
    const inside = '2026-11-20T03:00:00.000Z';

    expect(cardsOf(12000, cardBill('a', 5000, inside), cardBill('a', 7000, inside))).toEqual([
      { accountId: 'a', name: 'a', amount: 12000 },
    ]);
  });
});
