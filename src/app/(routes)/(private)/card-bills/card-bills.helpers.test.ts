import type { HistoryBill, HistoryInstallmentItem } from '@/types/routes-card-bills.type';
import { describe, expect, it } from 'vitest';
import {
  billBreakdown,
  billPhase,
  billSituation,
  canSettleBill,
  cellOf,
  closedDeltaPct,
  columnLabel,
  defaultCardId,
  describeClosing,
  hasPostedPurchases,
  installmentsOf,
  installmentTracks,
  isInformedTotal,
  legacySituation,
  limitUsedPct,
  monthLabel,
  selectBillOf,
  shortAmount,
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
    { number: 1, dueDate: '2026-12-07T03:00:00.000Z', projected: false, amount: 52944 },
    { number: 2, dueDate: '2027-01-07T03:00:00.000Z', projected: true, amount: 52944 },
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
        { number: 3, dueDate: '2026-12-07T03:00:00.000Z', projected: false, amount: 52944 },
        { number: 4, dueDate: '2026-12-07T03:00:00.000Z', projected: false, amount: 52944 },
        { number: 5, dueDate: '2026-12-07T03:00:00.000Z', projected: true, amount: 52944 },
      ],
    };

    expect(cellOf(anticipated, '2026-12-07T03:00:00.000Z')).toEqual({
      text: '3/5 · 4/5 · 5/5',
      projected: false,
    });
  });
});

describe('legacySituation', () => {
  const payment = { paidAt: '2026-12-04T12:00:00.000Z', source: 'manual' as const };

  it('tells a paid bill from a closed one still to be paid', () => {
    expect(legacySituation(bill({ payment }))).toBe('paid');
    expect(legacySituation(bill({}))).toBe('pending');
  });

  it('names the bill still receiving purchases and the ones after it', () => {
    expect(legacySituation(bill({ status: 'open' }))).toBe('current');
    expect(legacySituation(bill({ status: 'projected' }))).toBe('projected');
  });

  it('calls a bill paid ahead of its closing paid', () => {
    expect(legacySituation(bill({ status: 'open', payment }))).toBe('paid');
  });
});

const day = (value: string) => `${value}T03:00:00.000Z`;

const billOn = (due: string, overrides: Partial<HistoryBill> = {}) =>
  bill({ dueDate: day(due), ...overrides });

const categories = (...amounts: number[]): HistoryBill['categories'] =>
  amounts.map((amount, index) => ({ categoryId: `c${index}`, name: `C${index}`, amount }));

const purchase = (
  title: string,
  count: number,
  cells: [number, string][],
  amount: number,
  remaining = amount
): HistoryInstallmentItem => ({
  title,
  amount,
  count,
  remaining,
  installments: cells.map(([number, due]) => ({
    number,
    dueDate: day(due),
    projected: false,
    amount,
  })),
});

const lg = item;
const finishedPurchase = purchase(
  'TV',
  2,
  [
    [1, '2026-11-07'],
    [2, '2026-12-07'],
  ],
  1000,
  0
);

describe('describeClosing', () => {
  it.each([
    ['2026-12-28', '2026-12-26', 'fecha em 2 dias'],
    ['2026-12-27', '2026-12-26', 'fecha amanhã'],
    ['2026-12-26', '2026-12-26', 'fechada'],
    [null, '2026-12-26', null],
  ])('describes the closing on %s', (closing, today, expected) => {
    expect(describeClosing(closing, today)).toBe(expected);
  });

  it('takes the business day of an instant sent by the API', () => {
    expect(describeClosing('2026-12-28T02:00:00.000Z', '2026-12-26')).toBe('fecha amanhã');
  });
});

describe('billPhase', () => {
  it('places a bill before, on and after the owed one', () => {
    expect(billPhase(billOn('2026-12-07'), '2027-01-07')).toBe('past');
    expect(billPhase(billOn('2027-01-07'), '2027-01-07')).toBe('owed');
    expect(billPhase(billOn('2027-02-07'), day('2027-01-07'))).toBe('forecast');
  });

  it('follows the status without an owed bill', () => {
    expect(billPhase(bill({}), null)).toBe('past');
    expect(billPhase(bill({ status: 'open' }), null)).toBe('owed');
    expect(billPhase(bill({ status: 'projected' }), null)).toBe('forecast');
  });
});

describe('billSituation', () => {
  const payment = { paidAt: '2026-12-09T12:00:00.000Z', source: 'manual' as const };

  it('tells when a bill was paid, even if it is the owed one', () => {
    expect(billSituation(billOn('2026-12-07', { payment }), '2026-12-07')).toEqual({
      label: 'paga em 09/12',
      tone: 'good',
    });
  });

  it.each([
    ['closed', '2026-12-07', 'a pagar'],
    ['closed', '2027-01-07', 'pendente'],
    ['open', null, 'atual'],
    ['projected', null, 'prevista'],
  ] as const)('names a %s bill when the owed one is %s', (status, owedDue, label) => {
    expect(billSituation(billOn('2026-12-07', { status }), owedDue)).toEqual({
      label,
      tone: 'neutral',
    });
  });
});

describe('monthLabel', () => {
  it('adds the year in January and on the first column', () => {
    expect(monthLabel(day('2026-12-07'), false)).toBe('dez');
    expect(monthLabel(day('2027-01-07'), false)).toBe('jan/27');
    expect(monthLabel(day('2026-12-07'), true)).toBe('dez/26');
    expect(monthLabel('2027-01-01', false)).toBe('jan/27');
  });
});

describe('closedDeltaPct', () => {
  const bills = [
    billOn('2026-11-07', { total: 551925 }),
    billOn('2026-12-07', { total: 728523 }),
    billOn('2027-01-07', { total: 233637, status: 'open' }),
  ];

  it('compares only closed bills', () => {
    expect(closedDeltaPct(bills, bills[1]!.dueDate)).toBeCloseTo(32, 0);
    expect(closedDeltaPct(bills, bills[2]!.dueDate)).toBeNull();
    expect(closedDeltaPct(bills, bills[0]!.dueDate)).toBeNull();
  });

  it.each([
    [1000, 0],
    [0, 1000],
    [1000, -500],
    [1000, 1009],
  ])('does not compare %i followed by %i', (previous, current) => {
    const pair = [
      billOn('2026-11-07', { total: previous }),
      billOn('2026-12-07', { total: current }),
    ];

    expect(closedDeltaPct(pair, pair[1]!.dueDate)).toBeNull();
  });
});

describe('billBreakdown', () => {
  const pairs = (value: HistoryBill) =>
    billBreakdown(value).map(({ name, amount }) => [name, amount]);
  const sum = (value: HistoryBill) =>
    billBreakdown(value).reduce((total, { amount }) => total + amount, 0);

  it('breaks the bill into five categories, the rest, refunds and what has no detail', () => {
    const value = billOn('2026-12-07', {
      total: 1000,
      categories: categories(300, 250, 150, 100, 60, 30, 20, -40),
    });

    expect(pairs(value)).toEqual([
      ['C0', 300],
      ['C1', 250],
      ['C2', 150],
      ['C3', 100],
      ['C4', 60],
      ['Outras', 50],
      ['C7', -40],
      ['Não detalhado', 130],
    ]);
    expect(sum(value)).toBe(1000);
    expect(billBreakdown(value).map(({ tone }) => tone)).toEqual([0, 1, 2, 3, 4, 5, null, 6]);
  });

  it.each([
    [0, [300, -300]],
    [-200, [300, -500]],
  ])('still adds up to a total of %i', (total, amounts) => {
    const value = bill({ total, categories: categories(...amounts) });

    expect(sum(value)).toBe(total);
    expect(billBreakdown(value)).toHaveLength(2);
  });

  it('keeps a negative remainder out of the bar', () => {
    const value = bill({ total: 100, categories: categories(300) });

    expect(billBreakdown(value)[1]).toMatchObject({ amount: -200, tone: null });
  });

  it('has nothing to show for an empty bill', () => {
    expect(billBreakdown(bill({ total: 0 }))).toEqual([]);
  });
});

describe('hasPostedPurchases', () => {
  it('tells posted purchases from predicted installments only', () => {
    expect(hasPostedPurchases(bill({ categories: categories(300), projected: 100 }))).toBe(true);
    expect(hasPostedPurchases(bill({ categories: categories(100), projected: 100 }))).toBe(false);
    expect(hasPostedPurchases(bill({}))).toBe(false);
  });
});

describe('installmentsOf', () => {
  it('lists what falls on a projected bill', () => {
    const due = '2027-02-07T03:00:00.000Z';
    const withThird = {
      ...lg,
      installments: [
        ...lg.installments,
        { number: 3, dueDate: due, projected: true, amount: 52944 },
      ],
    };

    expect(installmentsOf([withThird, finishedPurchase], due)).toEqual([
      expect.objectContaining({ title: 'LG', position: '3/5', amount: 52944 }),
    ]);
  });

  it('adds up the installments anticipated onto one bill', () => {
    const anticipated = purchase(
      'LG',
      5,
      [
        [3, '2026-12-07'],
        [4, '2026-12-07'],
      ],
      52944
    );

    expect(installmentsOf([anticipated], '2026-12-07')).toEqual([
      expect.objectContaining({ position: '3/5 · 4/5', amount: 105888 }),
    ]);
  });
});

describe('installmentsOf with installments that differ by cents', () => {
  it('adds up the real amount of each one, not the series amount', () => {
    const uneven: HistoryInstallmentItem = {
      title: 'LG',
      amount: 3333,
      count: 3,
      remaining: 6667,
      installments: [
        { number: 2, dueDate: '2026-12-07', projected: false, amount: 3334 },
        { number: 3, dueDate: '2026-12-07', projected: false, amount: 3331 },
      ],
    };

    expect(installmentsOf([uneven], '2026-12-07')[0]!.amount).toBe(6665);
  });
});

describe('installmentTracks', () => {
  it('tracks an ongoing purchase around the owed bill', () => {
    const { ongoing, finished, remaining } = installmentTracks(
      [lg, finishedPurchase],
      '2027-01-07'
    );

    expect(ongoing).toEqual([
      expect.objectContaining({
        title: 'LG',
        count: 5,
        done: 1,
        current: 2,
        remaining: 211776,
        endsAt: '2027-04-07',
      }),
    ]);
    expect(finished).toEqual([
      expect.objectContaining({ title: 'TV', done: 2, current: null, endsAt: '2026-12-07' }),
    ]);
    expect(remaining).toBe(211776);
  });

  it('works out the end beyond the last column', () => {
    const long = purchase(
      'Notebook',
      24,
      [
        [1, '2026-12-07'],
        [13, '2027-12-07'],
      ],
      100
    );

    expect(installmentTracks([long], '2027-01-07').ongoing[0]!.endsAt).toBe('2028-11-07');
  });

  // 1 em nov, 2 e 5 (antecipada) em dez, 3 e 4 previstas
  const anticipated = purchase(
    'TV',
    5,
    [
      [1, '2026-11-07'],
      [2, '2026-12-07'],
      [5, '2026-12-07'],
      [3, '2027-01-07'],
      [4, '2027-02-07'],
    ],
    100
  );

  it('ends on the last bill and counts the anticipated installment as done', () => {
    expect(installmentTracks([anticipated], '2027-01-07').ongoing[0]).toMatchObject({
      done: 3,
      current: 3,
      endsAt: '2027-02-07',
    });
  });

  it('counts the anticipated installment when nothing falls on the owed bill', () => {
    const skipped = purchase(
      'TV',
      5,
      [
        [2, '2026-12-07'],
        [5, '2026-12-07'],
        [3, '2027-02-07'],
      ],
      100
    );

    expect(installmentTracks([skipped], '2027-01-07').ongoing[0]).toMatchObject({
      done: 3,
      current: null,
      endsAt: '2027-03-07',
    });
  });

  it('counts only the settled numbers without an owed bill', () => {
    const projected = {
      ...anticipated,
      installments: anticipated.installments.map((cell) => ({
        ...cell,
        projected: cell.dueDate >= day('2027-01-07'),
      })),
    };

    expect(installmentTracks([projected], null).ongoing[0]).toMatchObject({ done: 3 });
  });

  it('adds no month when the last installments were anticipated', () => {
    const tail = purchase(
      'TV',
      5,
      [
        [1, '2026-12-07'],
        [4, '2026-12-07'],
        [5, '2026-12-07'],
        [2, '2027-01-07'],
        [3, '2027-02-07'],
      ],
      100
    );

    expect(installmentTracks([tail], '2027-01-07').ongoing[0]).toMatchObject({
      done: 3,
      current: 2,
      endsAt: '2027-02-07',
    });
  });

  it('keeps as ongoing a purchase whose bills passed without being marked as paid', () => {
    const unpaid = purchase(
      'TV',
      2,
      [
        [1, '2026-11-07'],
        [2, '2026-12-07'],
      ],
      1000
    );
    const { ongoing, finished } = installmentTracks([unpaid], '2027-01-07');

    expect(ongoing[0]).toMatchObject({
      done: 2,
      count: 2,
      current: null,
      remaining: 1000,
      endsAt: '2026-12-07',
    });
    expect(finished).toEqual([]);
  });

  it('counts what came before when the owed bill has no installment of the purchase', () => {
    const later = purchase('Sofa', 10, [[4, '2027-03-07']], 100);

    expect(installmentTracks([later], '2027-01-07').ongoing[0]).toMatchObject({
      done: 3,
      current: null,
    });
  });

  it('counts the posted installments without an owed bill', () => {
    expect(installmentTracks([lg], null).ongoing[0]).toMatchObject({ done: 1, current: null });
  });

  it('tells apart two purchases with the same name', () => {
    const { ongoing } = installmentTracks([lg, lg], '2027-01-07');

    expect(ongoing[0]!.key).not.toBe(ongoing[1]!.key);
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

describe('selectBillOf', () => {
  const closed = bill({});
  const open = bill({ dueDate: '2027-01-07T03:00:00.000Z', status: 'open' });
  const projected = bill({ dueDate: '2027-02-07T03:00:00.000Z', status: 'projected' });
  const bills = [closed, open, projected];

  it('takes the picked bill, else the owed one', () => {
    expect(selectBillOf(bills, closed.dueDate, open.dueDate)).toBe(closed);
    expect(selectBillOf(bills, '2020-01-07T03:00:00.000Z', projected.dueDate)).toBe(projected);
  });

  it('takes the open bill, else the last one, without the owed date', () => {
    expect(selectBillOf(bills, null, null)).toBe(open);
    expect(selectBillOf([closed], null, null)).toBe(closed);
    expect(selectBillOf([], null, null)).toBeNull();
  });
});

describe('limitUsedPct', () => {
  it('rounds the used share and has none without a limit', () => {
    expect(limitUsedPct({ total: 1101000, used: 530929, available: 0 })).toBe(48);
    expect(limitUsedPct({ total: 0, used: 100, available: 0 })).toBeNull();
    expect(limitUsedPct(null)).toBeNull();
  });
});

describe('shortAmount', () => {
  it('shortens to fit a column', () => {
    expect(shortAmount(728523)).toBe('7,3 mil');
    expect(shortAmount(95934)).toBe('959');
    expect(shortAmount(99960)).toBe('1 mil');
    expect(shortAmount(-150000)).toBe('−1,5 mil');
  });
});

describe('isInformedTotal', () => {
  const categories = [{ categoryId: 'a', name: 'A', amount: 100 }];

  it('is true only when the informed value is above what is known', () => {
    expect(isInformedTotal(bill({ total: 500, informed: 500, categories }))).toBe(true);
    expect(isInformedTotal(bill({ total: 100, informed: 50, categories }))).toBe(false);
    expect(isInformedTotal(bill({ total: 100, informed: 100, categories }))).toBe(false);
    expect(isInformedTotal(bill({ total: 500, categories }))).toBe(false);
  });
});

describe('canSettleBill', () => {
  const owed = '2027-01-07';
  const later = { dueDate: '2027-02-07T03:00:00.000Z' };

  it('refuses the bills after the owed one that are not paid', () => {
    expect(canSettleBill(bill({ ...later, status: 'projected' }), owed)).toBe(false);
    expect(canSettleBill(bill({ ...later, status: 'open' }), owed)).toBe(false);
  });

  it('accepts the owed bill, the earlier ones and a paid one', () => {
    expect(canSettleBill(bill({ dueDate: owed, status: 'projected' }), owed)).toBe(true);
    expect(canSettleBill(bill({}), owed)).toBe(true);
    const payment = { paidAt: later.dueDate, source: 'manual' as const };
    expect(canSettleBill(bill({ ...later, payment }), owed)).toBe(true);
  });

  it('only lets a closed bill be marked when the owed one is unknown', () => {
    expect(canSettleBill(bill({ status: 'closed' }), null)).toBe(true);
    expect(canSettleBill(bill({ ...later, status: 'open' }), null)).toBe(false);
    expect(canSettleBill(bill({ ...later, status: 'projected' }), null)).toBe(false);
  });

  it('keeps the undo of a paid bill when the owed one is unknown', () => {
    const payment = { paidAt: later.dueDate, source: 'manual' as const };

    expect(canSettleBill(bill({ ...later, status: 'open', payment }), null)).toBe(true);
  });
});

describe('hasPostedPurchases with refunds', () => {
  it('counts a refund that cancels the purchases out', () => {
    const categories = [
      { categoryId: 'a', name: 'A', amount: 1000 },
      { categoryId: 'b', name: 'B', amount: -1000 },
    ];

    expect(hasPostedPurchases(bill({ total: 0, categories }))).toBe(true);
  });
});
