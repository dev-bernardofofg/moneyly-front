import type { HistoryBill, HistoryInstallmentItem } from '@/types/routes-card-bills.type';
import { describe, expect, it } from 'vitest';
import { cellOf, columnLabel, hasForecast, toChartRows } from './card-bills.helpers';

const bill = (overrides: Partial<HistoryBill>): HistoryBill => ({
  dueDate: '2026-12-07T03:00:00.000Z',
  status: 'closed',
  total: 728523,
  installments: 273677,
  other: 454846,
  informed: null,
  payment: null,
  ...overrides,
});

const item: HistoryInstallmentItem = {
  title: 'LG',
  amount: 52944,
  count: 5,
  remaining: 211776,
  installments: [
    { number: 1, dueDate: '2026-12-07T03:00:00.000Z', projected: false },
    { number: 2, dueDate: '2027-01-07T03:00:00.000Z', projected: true },
  ],
};

describe('columnLabel', () => {
  it('names a closed bill by its month and year', () => {
    expect(columnLabel(bill({}))).toBe('dez/26');
  });

  it('marks a bill that is still open or only projected', () => {
    const due = '2027-01-07T03:00:00.000Z';

    expect(columnLabel(bill({ dueDate: due, status: 'open' }))).toBe('jan/27*');
    expect(columnLabel(bill({ dueDate: due, status: 'projected' }))).toBe('jan/27*');
  });
});

describe('toChartRows', () => {
  it('puts a closed bill in the solid series and the others in the forecast series', () => {
    const open = bill({
      dueDate: '2027-01-07T03:00:00.000Z',
      status: 'open',
      installments: 95934,
      other: 137703,
    });

    expect(toChartRows([bill({}), open])).toEqual([
      {
        name: 'dez/26',
        installments: 273677,
        other: 454846,
        forecastInstallments: 0,
        forecastOther: 0,
      },
      {
        name: 'jan/27*',
        installments: 0,
        other: 0,
        forecastInstallments: 95934,
        forecastOther: 137703,
      },
    ]);
  });
});

describe('cellOf', () => {
  it('tells which installment falls on a bill and whether it is projected', () => {
    expect(cellOf(item, '2026-12-07T03:00:00.000Z')).toEqual({ text: '1/5', projected: false });
    expect(cellOf(item, '2027-01-07T03:00:00.000Z')).toEqual({ text: '2/5', projected: true });
  });

  it('returns nothing for a bill without an installment of the purchase', () => {
    expect(cellOf(item, '2027-02-07T03:00:00.000Z')).toBeNull();
  });
});

describe('hasForecast', () => {
  it('is true only when some installment is projected', () => {
    expect(hasForecast([item])).toBe(true);
    expect(hasForecast([{ ...item, installments: [item.installments[0]!] }])).toBe(false);
    expect(hasForecast([])).toBe(false);
  });
});
