import { describe, expect, it } from 'vitest';
import { describeBalanceDelta, describeFlowDelta } from './delta-pill.helpers';

const previous = (total: number, confidence = 'high' as const) => ({
  date: '2026-11-25T03:00:00.000Z',
  total,
  confidence,
});
const current = (total: number) => ({ total, confidence: 'high' as const });

describe('describeFlowDelta', () => {
  it.each([
    [4, 'income', { direction: 'up', tone: 'good', text: '4%' }],
    [-31.9, 'expense', { direction: 'down', tone: 'good', text: '32%' }],
    [27, 'expense', { direction: 'up', tone: 'bad', text: '27%' }],
    [-18, 'income', { direction: 'down', tone: 'bad', text: '18%' }],
    [0.5, 'income', null],
    [null, 'expense', null],
  ] as const)('describes a %s change of %s', (delta, flow, expected) => {
    expect(describeFlowDelta(delta, flow)).toEqual(expected);
  });
});

describe('describeBalanceDelta', () => {
  it('compares the balance in percent when both are positive', () => {
    expect(describeBalanceDelta(current(124000), previous(105000))).toEqual({
      direction: 'up',
      tone: 'good',
      text: '18% que no período passado',
    });
    expect(describeBalanceDelta(current(80000), previous(100000))).toMatchObject({
      direction: 'down',
      tone: 'bad',
    });
  });

  it.each([
    [10000, -5000, /^R\$\s150,00 a mais que no período passado$/],
    [-5000, 10000, /^R\$\s150,00 a menos que no período passado$/],
  ])('says in words which way %i went from %i, in reais', (total, before, text) => {
    expect(describeBalanceDelta(current(total), previous(before))?.text).toMatch(text);
  });

  it('stays quiet without a fair comparison', () => {
    expect(describeBalanceDelta(current(100), null)).toBeNull();
    expect(describeBalanceDelta({ total: 100, confidence: 'low' }, previous(200))).toBeNull();
    expect(describeBalanceDelta(current(100500), previous(100000))).toBeNull();
  });
});
