import { describe, expect, it } from 'vitest';
import { rankAmounts } from './category-ranking.helpers';

const row = (key: string, amount: number) => ({ key, name: key.toUpperCase(), amount });

describe('rankAmounts', () => {
  it('drops the empty rows and puts the biggest first', () => {
    const ranking = rankAmounts([row('a', 0), row('b', 300), row('c', 500)]);

    expect(ranking).toEqual([row('c', 500), row('b', 300)]);
  });

  it('folds everything after the fifth into one row', () => {
    const rows = [700, 600, 500, 400, 300, 200, 100].map((amount) => row(`c${amount}`, amount));

    const ranking = rankAmounts(rows);

    expect(ranking).toHaveLength(6);
    expect(ranking[5]).toEqual({ key: 'folded-categories', name: 'Outras', amount: 300 });
  });
});
