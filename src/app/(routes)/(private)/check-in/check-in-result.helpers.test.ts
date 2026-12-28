import { describe, expect, it } from 'vitest';
import { describeBalanceChange } from './check-in-result.helpers';

const change = (before: number | null, total: number | null) => ({
  before,
  after: total === null ? null : { total, fill: 0.5 },
});

describe('describeBalanceChange', () => {
  it.each([
    [-5000, 10000, 'up', 'good', /^R\$\s150,00 a mais$/],
    [10000, -5000, 'down', 'bad', /^R\$\s150,00 a menos$/],
  ])('goes from %i to %i', (before, total, direction, tone, text) => {
    const pill = describeBalanceChange(change(before, total));

    expect(pill).toMatchObject({ direction, tone });
    expect(pill?.text).toMatch(text);
  });

  it.each([
    ['nothing changed', 100, 100],
    ['there is no balance before', null, 100],
    ['there is no balance after', 100, null],
  ])('stays quiet when %s', (_, before, total) => {
    expect(describeBalanceChange(change(before, total))).toBeNull();
  });
});
