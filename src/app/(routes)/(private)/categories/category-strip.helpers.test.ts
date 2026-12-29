import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { IHistoryCategory } from '@/types/routes-insights.type';
import { describe, expect, it } from 'vitest';
import { historyCategory, historyItem, insightsWith } from '../insights/insights.fixtures';
import { periodSegments, undetailedOf } from './category-strip.helpers';

// Dados inventados.
const category = (id: string, name: string): Category => ({
  id,
  name,
  userId: null,
  isGlobal: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
});

const categories = [category('home', 'Moradia'), category('food', 'Alimentação')];

const selected = (rows: IHistoryCategory[]) =>
  insightsWith([
    historyItem(10, { categories: [historyCategory('home', 999999)] }),
    historyItem(11, { isSelected: true, categories: rows }),
  ]);

const unposted = (amount: number) => historyCategory('card-unposted', amount, { unposted: amount });

describe('periodSegments', () => {
  it('goes from the biggest category to hidden and then undetailed', () => {
    const insights = selected([
      unposted(50000),
      historyCategory('food', 20000),
      historyCategory('gone-1', 40000),
      historyCategory('home', 30000),
      historyCategory('gone-2', 10000),
    ]);

    expect(periodSegments({ insights, categories })).toEqual([
      { id: 'home', name: 'Moradia', amount: 30000, kind: 'category', sharePct: 20 },
      { id: 'food', name: 'Alimentação', amount: 20000, kind: 'category', sharePct: 13 },
      { id: 'hidden', name: 'Ocultas', amount: 50000, kind: 'hidden', sharePct: 33 },
      {
        id: 'undetailed',
        name: 'Não detalhado',
        amount: 50000,
        kind: 'undetailed',
        sharePct: 33,
      },
    ]);
  });

  it('adds up to everything that left, including what is hidden', () => {
    const rows = [historyCategory('home', 30000), historyCategory('gone', 700), unposted(1234)];
    const segments = periodSegments({ insights: selected(rows), categories });

    expect(segments.reduce((sum, { amount }) => sum + amount, 0)).toBe(31934);
  });

  it('leaves out refunds and never reads a real expense as 0%', () => {
    const insights = selected([
      historyCategory('home', 1000000),
      historyCategory('food', 100),
      historyCategory('gone', -500),
    ]);

    expect(
      periodSegments({ insights, categories }).map(({ id, sharePct }) => [id, sharePct])
    ).toEqual([
      ['home', 100],
      ['food', 1],
    ]);
  });

  it('has no segment without spending or without the chosen period', () => {
    expect(periodSegments({ insights: selected([]), categories })).toEqual([]);
    expect(periodSegments({ insights: insightsWith([historyItem(11)]), categories })).toEqual([]);
  });
});

describe('undetailedOf', () => {
  it('splits the whole bill between what is missing and what is already in the cards', () => {
    const insights = selected([
      unposted(78000),
      historyCategory('home', 30000, { unposted: 12000 }),
      historyCategory('gone', 10000, { unposted: 10000 }),
    ]);

    expect(undetailedOf(insights)).toEqual({ amount: 78000, missingPct: 78, postedPct: 22 });
  });

  it('is all missing without installments', () => {
    const insights = selected([unposted(500), historyCategory('home', 30000)]);

    expect(undetailedOf(insights)).toEqual({ amount: 500, missingPct: 100, postedPct: 0 });
  });

  it.each([
    [1000000, 1, 99, 1],
    [1, 1000000, 1, 99],
  ])('shows neither side as 0: %i missing, %i posted', (missing, posted, first, second) => {
    const insights = selected([
      unposted(missing),
      historyCategory('home', posted, { unposted: posted }),
    ]);

    expect(undetailedOf(insights)).toMatchObject({ missingPct: first, postedPct: second });
  });

  it('is null without a bill missing its purchases', () => {
    expect(undetailedOf(selected([historyCategory('home', 100, { unposted: 50 })]))).toBeNull();
    expect(undetailedOf(insightsWith([historyItem(11)]))).toBeNull();
  });
});
