import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { transactionItem } from './transaction.table.fixtures';
import {
  categoryStyle,
  dayLabel,
  paymentLabel,
  repeatedDayIds,
  weekdayLabel,
} from './transaction.table.helpers';

const EARLY_DAY = '2026-12-05T02:00:00.000Z';

describe('day labels', () => {
  beforeEach(() => vi.useFakeTimers({ now: Date.parse('2026-12-28T12:00:00.000Z') }));
  afterEach(() => vi.useRealTimers());

  it('reads the day in Sao Paulo', () => {
    expect(dayLabel(EARLY_DAY)).toBe('4 dez');
    expect(weekdayLabel(EARLY_DAY)).toBe('sex');
    expect(weekdayLabel('2026-12-05T03:00:00.000Z')).toBe('sáb');
  });

  it('shows the year only when it is not the current one', () => {
    expect(dayLabel('2025-12-04T03:00:00.000Z')).toBe('4 dez 2025');
  });
});

describe('repeatedDayIds', () => {
  it('marks the rows on the same day as the one above', () => {
    const rows = [
      transactionItem({ id: '1', date: '2026-12-04T15:00:00.000Z' }),
      transactionItem({ id: '2', date: '2026-12-04T03:00:00.000Z' }),
      transactionItem({ id: '3', date: '2026-12-03T03:00:00.000Z' }),
    ];

    expect([...repeatedDayIds(rows)]).toEqual(['2']);
  });
});

describe('paymentLabel', () => {
  it.each([
    ['pix', 'Pix'],
    ['debit', 'Débito'],
    ['boleto', 'Boleto'],
    ['refund', 'Estorno'],
  ] as const)('names %s', (paymentMethod, label) => {
    expect(paymentLabel(transactionItem({ paymentMethod }))).toBe(label);
  });

  it('shows the bill on a card', () => {
    const item = transactionItem({
      billDueDate: '2027-01-07T03:00:00.000Z',
      paymentMethod: 'refund',
    });

    expect(paymentLabel(item)).toBe('fatura 7 jan');
  });

  it('has nothing to say without either', () => {
    expect(paymentLabel(transactionItem())).toBeNull();
  });
});

describe('categoryStyle', () => {
  it('gives known categories their own color and icon', () => {
    expect(categoryStyle('Contas').color).toBe('var(--series-1)');
    expect(categoryStyle('Contas').Icon).not.toBe(categoryStyle('Lazer').Icon);
  });

  it('uses one neutral style for a category the person created', () => {
    expect(categoryStyle('Aquário')).toBe(categoryStyle('constructor'));
  });
});
