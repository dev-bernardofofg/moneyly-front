import type { HistoryBill, HistoryInstallmentItem } from '@/types/routes-card-bills.type';
import { describe, expect, it } from 'vitest';
import {
  billSituation,
  cellOf,
  columnLabel,
  defaultCardId,
  toChartRows,
} from './card-bills.helpers';

const bill = (overrides: Partial<HistoryBill>): HistoryBill => ({
  dueDate: '2026-12-07T03:00:00.000Z',
  status: 'closed',
  total: 728523,
  installments: 273677,
  other: 454846,
  informed: null,
  payment: null,
  projected: 0,
  categories: [],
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

describe('cellOf with several installments on one bill', () => {
  it('lists every installment that was posted on the same bill', () => {
    const anticipated: HistoryInstallmentItem = {
      ...item,
      installments: [
        { number: 3, dueDate: '2026-12-07T03:00:00.000Z', projected: false },
        { number: 4, dueDate: '2026-12-07T03:00:00.000Z', projected: false },
        { number: 5, dueDate: '2026-12-07T03:00:00.000Z', projected: true },
      ],
    };

    expect(cellOf(anticipated, '2026-12-07T03:00:00.000Z')).toEqual({
      text: '3/5 · 4/5 · 5/5',
      projected: false,
    });
  });
});

describe('billSituation', () => {
  const payment = { paidAt: '2026-12-04T12:00:00.000Z', source: 'manual' as const };

  it('tells a paid bill from a closed one still to be paid', () => {
    expect(billSituation(bill({ payment }))).toBe('paid');
    expect(billSituation(bill({}))).toBe('pending');
  });

  it('names the bill still receiving purchases and the ones after it', () => {
    expect(billSituation(bill({ status: 'open' }))).toBe('current');
    expect(billSituation(bill({ status: 'projected' }))).toBe('projected');
  });

  it('calls a bill paid ahead of its closing paid', () => {
    expect(billSituation(bill({ status: 'open', payment }))).toBe('paid');
  });
});

describe('defaultCardId', () => {
  const cards = [
    { id: 'nubank', name: 'Nubank' },
    { id: 'inter', name: 'Inter' },
  ];

  it('starts on the card with the largest open bill', () => {
    const bills = [
      { accountId: 'nubank', total: 19946 },
      { accountId: 'inter', total: 233637 },
    ];

    expect(defaultCardId(cards, bills)).toBe('inter');
  });

  it('starts on the first card while the bills are not known', () => {
    expect(defaultCardId(cards, undefined)).toBe('nubank');
  });

  it('ignores the bill of a card that is not listed', () => {
    expect(defaultCardId(cards, [{ accountId: 'removed', total: 999999 }])).toBe('nubank');
  });

  it('has no card to start on when there is none', () => {
    expect(defaultCardId([], undefined)).toBeUndefined();
  });
});
