import { describe, expect, it } from 'vitest';
import { visibleAmount } from './money-flow-chart.helpers';

const plain = (text: string) => text.replaceAll('\u00a0', ' ');

describe('visibleAmount', () => {
  it('shortens from one real up', () => {
    expect(plain(visibleAmount(123456, true))).toBe('R$ 1,2 mil');
    expect(plain(visibleAmount(100, true))).toBe('R$ 1');
  });

  it('writes the cents in full under one real', () => {
    expect(plain(visibleAmount(99, true))).toBe('R$ 0,99');
    expect(plain(visibleAmount(4, true))).toBe('R$ 0,04');
  });
});
