import type { CardBills } from '@/api/generated/types/CardBills';
import { describe, expect, it } from 'vitest';
import { panelInsights } from './insights.fixtures';
import { undetailedCards } from './panel-undetailed.helpers';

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
