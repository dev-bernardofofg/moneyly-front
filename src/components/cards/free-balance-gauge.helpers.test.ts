import { describe, expect, it } from 'vitest';
import { GAUGE_CENTER, GAUGE_TICKS } from './free-balance-gauge.constant';
import { buildGaugeTicks, gaugeFill } from './free-balance-gauge.helpers';

const balance = (total: number, accountsBalance: number, otherIncome = 0) => ({
  total,
  components: { accountsBalance, otherIncome, recurringExpense: 0, cardBills: 0 },
});

describe('gaugeFill', () => {
  it.each([
    ['the share that is still free', balance(124000, 149000, 21000), 124000 / 170000],
    ['empty when negative', balance(-32000, 90000), 0],
    ['empty without a base', balance(0, 0), 0],
    ['never above full', balance(200, 100), 1],
  ])('is %s', (_, input, expected) => {
    expect(gaugeFill(input)).toBeCloseTo(expected);
  });
});

describe('buildGaugeTicks', () => {
  it('draws 44 ticks and fills the first ones in proportion', () => {
    const ticks = buildGaugeTicks(0.5);

    expect(GAUGE_TICKS).toBe(44);
    expect(ticks).toHaveLength(44);
    expect(ticks.map((tick) => tick.filled)).toEqual([
      ...Array(22).fill(true),
      ...Array(22).fill(false),
    ]);
  });

  it('leaves the gap of the arc at the bottom', () => {
    const ticks = buildGaugeTicks(1);
    const first = ticks[0]!;
    const last = ticks[ticks.length - 1]!;

    expect(first.x1).toBeLessThan(GAUGE_CENTER.x);
    expect(first.y1).toBeGreaterThan(GAUGE_CENTER.y);
    expect(last.x1 + first.x1).toBeCloseTo(2 * GAUGE_CENTER.x);
    expect(last.y1).toBeCloseTo(first.y1);
  });
});
