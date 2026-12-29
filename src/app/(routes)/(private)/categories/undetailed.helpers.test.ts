import type { IHistoryCategory } from '@/types/routes-insights.type';
import { describe, expect, it } from 'vitest';
import { historyCategory, historyItem, insightsWith } from '../insights/insights.fixtures';
import { undetailedShareOf } from './undetailed.helpers';

// Dados inventados.
const selected = (rows: IHistoryCategory[]) =>
  insightsWith([
    historyItem(10, { categories: [historyCategory('home', 999999)] }),
    historyItem(11, { isSelected: true, categories: rows }),
  ]);

const unposted = (amount: number) => historyCategory('card-unposted', amount, { unposted: amount });

describe('undetailedShareOf', () => {
  it('splits the whole bill between what is missing and what is already in the cards', () => {
    const insights = selected([
      unposted(78000),
      historyCategory('home', 30000, { unposted: 12000 }),
      historyCategory('gone', 10000, { unposted: 10000 }),
    ]);

    expect(undetailedShareOf(insights)).toEqual({ amount: 78000, missingPct: 78, postedPct: 22 });
  });

  it('is all missing without installments', () => {
    const insights = selected([unposted(500), historyCategory('home', 30000)]);

    expect(undetailedShareOf(insights)).toEqual({ amount: 500, missingPct: 100, postedPct: 0 });
  });

  it.each([
    [1000000, 1, 99, 1],
    [1, 1000000, 1, 99],
  ])('shows neither side as 0: %i missing, %i posted', (missing, posted, first, second) => {
    const insights = selected([
      unposted(missing),
      historyCategory('home', posted, { unposted: posted }),
    ]);

    expect(undetailedShareOf(insights)).toMatchObject({ missingPct: first, postedPct: second });
  });

  it('is null without a bill missing its purchases', () => {
    expect(
      undetailedShareOf(selected([historyCategory('home', 100, { unposted: 50 })]))
    ).toBeNull();
    expect(undetailedShareOf(insightsWith([historyItem(11)]))).toBeNull();
  });
});
