import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { describe, expect, it } from 'vitest';
import { historyCategory, historyItem, insightsWith, panelInsights } from './insights.fixtures';
import { categoryDetail, panelView, refundOf } from './panel.helpers';
import { buildRiver } from './river.helpers';

const riverOf = (insights: FinancialInsights) =>
  buildRiver({ insights, maxPeriods: 6, firstPeriodId: null });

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

  it('opens the category that zeroed and is in no column', () => {
    const zeroed = panelInsights();
    zeroed.zeroedCategories = [{ categoryId: 'trip', name: 'Viagem', averageAmount: 45000 }];
    const input = { insights: zeroed, river: riverOf(zeroed) };

    expect(panelView({ ...input, categoryId: 'trip' })).toEqual({ kind: 'category', id: 'trip' });
    expect(categoryDetail(input, 'trip')).toMatchObject({ name: 'Viagem', amount: 0 });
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
