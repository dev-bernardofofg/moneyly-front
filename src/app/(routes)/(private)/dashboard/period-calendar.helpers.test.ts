import type {
  DashboardBill,
  FreeBalanceEvent,
  ICalendar,
  ICalendarInput,
} from '@/types/routes-dashboard.type';
import { describe, expect, it } from 'vitest';
import { buildCalendar, describeCell, spentByDay } from './period-calendar.helpers';

const input = (over: Partial<ICalendarInput> = {}): ICalendarInput => ({
  periodStart: '2026-12-05',
  periodLastDay: '2027-01-04',
  today: '2026-12-25',
  salaryDay: '2027-01-05',
  isCurrent: true,
  coveredThrough: '2026-12-09',
  spentByDay: new Map(),
  events: [],
  bills: [],
  ...over,
});
const cell = (calendar: ICalendar, day: string) =>
  calendar.weeks.flat().find((c) => c.day === day)!;
const event = (
  date: string,
  amount: number,
  kind: FreeBalanceEvent['kind'] = 'recurring_expense'
) => ({
  date: `${date}T03:00:00.000Z`,
  kind,
  name: 'Item',
  amount,
  accountId: 'a1',
});
const bill = (accountId: string, dueDate: string | null) =>
  ({ accountId, dueDate, dueDay: 4, name: accountId }) as DashboardBill;
const dueOn = (accountId: string, day: string) => bill(accountId, `${day}T03:00:00.000Z`);
const allEntries = (calendar: ICalendar) => calendar.weeks.flat().flatMap((c) => c.entries);
const cellBills = (calendar: ICalendar) => calendar.weeks.flat().flatMap((c) => c.bills);
const ids = (bills: DashboardBill[]) => bills.map((b) => b.accountId);
const paidOn = (day: string) => ({
  dueDate: `${day}T03:00:00.000Z`,
  total: 5000,
  payment: { paidAt: `${day}T12:00:00.000Z`, source: 'manual' as const },
});
const paidBills = (calendar: ICalendar) => calendar.weeks.flat().flatMap((c) => c.paidBills);

describe('buildCalendar', () => {
  it('covers whole weeks from monday until the salary day', () => {
    const { weeks } = buildCalendar(input());

    expect(weeks[0]![0]!.day).toBe('2026-11-30');
    expect(weeks.at(-1)!.at(-1)!.day).toBe('2027-01-10');
    expect(cell({ weeks, billsOutside: [] }, '2026-12-04').inRange).toBe(false);
    expect(cell({ weeks, billsOutside: [] }, '2027-01-05')).toMatchObject({
      inRange: true,
      isPayday: true,
    });
  });

  it('keeps only the last weeks of a very long period', () => {
    const { weeks } = buildCalendar(input({ periodStart: '2026-09-05' }));

    expect(weeks).toHaveLength(8);
    expect(weeks.at(-1)!.at(-1)!.day).toBe('2027-01-10');
  });

  it('ranks the spent days in thirds', () => {
    const calendar = buildCalendar(
      input({
        spentByDay: new Map([
          ['2026-12-05', 1500],
          ['2026-12-06', 12000],
          ['2026-12-07', 46000],
        ]),
      })
    );

    expect(
      ['2026-12-05', '2026-12-06', '2026-12-07'].map((day) => cell(calendar, day).level)
    ).toEqual([1, 2, 3]);
  });

  it('ignores spending on the faded days outside the period', () => {
    const calendar = buildCalendar(
      input({
        spentByDay: new Map([
          ['2026-12-04', 999999],
          ['2026-12-05', 100],
        ]),
      })
    );

    expect(cell(calendar, '2026-12-04')).toMatchObject({ spent: 0, level: 0 });
    expect(cell(calendar, '2026-12-05')).toMatchObject({ spent: 100, level: 3 });
  });

  it('marks past days without statement, unless something was recorded', () => {
    const calendar = buildCalendar(input({ spentByDay: new Map([['2026-12-15', 100]]) }));

    expect(cell(calendar, '2026-12-10').isMissing).toBe(true);
    expect(cell(calendar, '2026-12-15').isMissing).toBe(false);
    expect(cell(calendar, '2026-12-09').isMissing).toBe(false);
    expect(cell(buildCalendar(input({ coveredThrough: null })), '2026-12-10').isMissing).toBe(
      false
    );
  });

  it('puts pending past items on today and keeps every amount', () => {
    const events = [
      event('2026-12-20', 700),
      event('2026-12-30', 26600),
      event('2027-01-04', 19448, 'card_bill'),
    ];
    const calendar = buildCalendar(input({ events }));
    const entries = allEntries(calendar);

    expect(cell(calendar, '2026-12-25').entries).toMatchObject([
      { amount: 700, isPending: true, day: '2026-12-20' },
    ]);
    expect(cell(calendar, '2026-12-30').entries).toMatchObject([
      { amount: 26600, isPending: false },
    ]);
    expect(entries.reduce((total, entry) => total + entry.amount, 0)).toBe(46748);
  });

  it('shows only the spending on a past period', () => {
    const calendar = buildCalendar(
      input({
        periodStart: '2026-11-05',
        periodLastDay: '2026-12-04',
        isCurrent: false,
        events: [event('2026-12-30', 1)],
      })
    );
    const cells = calendar.weeks.flat();

    expect(cells.some((c) => c.isToday || c.isPayday || c.entries.length > 0)).toBe(false);
  });

  it('does not cut the bills of another period at the next salary', () => {
    const calendar = buildCalendar(
      input({
        periodStart: '2027-02-05',
        periodLastDay: '2027-03-04',
        isCurrent: false,
        bills: [dueOn('future', '2027-02-10')],
      })
    );

    expect(ids(cell(calendar, '2027-02-10').bills)).toEqual(['future']);
    expect(calendar.billsOutside).toEqual([]);
  });

  it('places every bill exactly once', () => {
    const bills = [
      dueOn('inside', '2027-01-04'),
      dueOn('after', '2027-01-07'),
      dueOn('salary', '2027-01-05'),
      bill('undated', null),
    ];
    const calendar = buildCalendar(input({ bills }));

    expect(ids(cell(calendar, '2027-01-04').bills)).toEqual(['inside']);
    expect(ids(calendar.billsOutside)).toEqual(['salary', 'after', 'undated']);
    expect(ids(cellBills(calendar))).toEqual(['inside']);
  });

  it('keeps today and its pending items on an overdue period', () => {
    const calendar = buildCalendar(
      input({
        periodStart: '2026-11-05',
        periodLastDay: '2026-12-18',
        salaryDay: null,
        events: [event('2026-12-18', 700)],
      })
    );

    expect(cell(calendar, '2026-12-25')).toMatchObject({
      inRange: true,
      isToday: true,
      entries: [{ amount: 700, isPending: true }],
    });
  });

  it('keeps today on the closing day, when the open period only starts tomorrow', () => {
    const calendar = buildCalendar(
      input({
        periodStart: '2026-12-28',
        periodLastDay: '2027-01-27',
        today: '2026-12-27',
        events: [event('2026-12-20', 700), event('2026-12-27', 300)],
      })
    );

    expect(cell(calendar, '2026-12-27')).toMatchObject({
      inRange: true,
      isToday: true,
      entries: [
        { amount: 700, isPending: true },
        { amount: 300, isPending: false },
      ],
    });
  });

  it('sends the bills from the salary on to the list when it comes before the period end', () => {
    const calendar = buildCalendar(
      input({
        salaryDay: '2026-12-30',
        bills: [dueOn('before', '2026-12-29'), dueOn('later', '2027-01-02')],
      })
    );

    expect(cell(calendar, '2026-12-30').isPayday).toBe(true);
    expect(calendar.weeks.at(-1)!.at(-1)!.day).toBe('2027-01-10');
    expect(ids(cellBills(calendar))).toEqual(['before']);
    expect(ids(calendar.billsOutside)).toEqual(['later']);
  });

  it('stretches the grid to an event dated after the period and the salary', () => {
    const calendar = buildCalendar(input({ salaryDay: null, events: [event('2027-01-12', 500)] }));

    expect(cell(calendar, '2027-01-12')).toMatchObject({
      inRange: true,
      entries: [{ amount: 500 }],
    });
  });

  it('never cuts today out when the salary is months ahead', () => {
    const events = [event('2026-12-20', 700), event('2026-12-30', 100), event('2027-03-01', 200)];
    const calendar = buildCalendar(
      input({ salaryDay: '2027-03-05', events, bills: [dueOn('old', '2026-12-10')] })
    );

    expect(calendar.weeks[0]![0]!.day).toBe('2026-12-21');
    expect(allEntries(calendar).map((entry) => entry.amount)).toEqual([700, 100, 200]);
    expect(ids(calendar.billsOutside)).toEqual(['old']);
  });

  it('shows a paid bill on its due day, from the lastPaid of the next one', () => {
    const lastPaid = paidOn('2026-12-10');
    const calendar = buildCalendar(
      input({ bills: [{ ...dueOn('card', '2027-01-10'), lastPaid }] })
    );
    const day = cell(calendar, '2026-12-10');

    expect(day.paidBills).toEqual([{ accountId: 'card', name: 'card', lastPaid }]);
    expect(day.bills).toEqual([]);
    expect(ids(calendar.billsOutside)).toEqual(['card']);
    expect(describeCell(day)).toBe('10 de dezembro, sem extrato, fatura card paga');
  });

  it('does not repeat a payment already returned on the bill of the same card', () => {
    const paid = { ...dueOn('card', '2026-12-10'), payment: paidOn('2026-12-10').payment };
    const next = { ...dueOn('card', '2027-01-04'), lastPaid: paidOn('2026-12-10') };
    const other = { ...dueOn('other', '2027-01-10'), lastPaid: paidOn('2026-12-10') };
    const calendar = buildCalendar(input({ bills: [next, other, paid] }));
    const day = cell(calendar, '2026-12-10');

    expect(ids(day.bills)).toEqual(['card']);
    expect(day.paidBills.map((item) => item.accountId)).toEqual(['other']);
  });

  it('adds nothing for a payment due outside the grid', () => {
    const next = { ...dueOn('card', '2027-01-04'), lastPaid: paidOn('2026-10-10') };
    const calendar = buildCalendar(input({ bills: [next] }));

    expect(paidBills(calendar)).toEqual([]);
    expect(ids(cell(calendar, '2027-01-04').bills)).toEqual(['card']);
  });

  it('places two bills of the same card once each', () => {
    const bills = [dueOn('card', '2026-12-10'), dueOn('card', '2027-01-10')];
    const calendar = buildCalendar(input({ bills }));

    expect(cellBills(calendar)).toEqual([bills[0]]);
    expect(calendar.billsOutside).toEqual([bills[1]]);
  });

  it('reads an instant near midnight as the day in São Paulo', () => {
    const calendar = buildCalendar(
      input({
        bills: [
          bill('late', '2027-01-05T02:59:00.000Z'),
          bill('salary', '2027-01-05T03:00:00.000Z'),
        ],
        events: [{ ...event('2026-12-30', 100), date: '2026-12-31T02:00:00.000Z' }],
      })
    );

    expect(ids(cell(calendar, '2027-01-04').bills)).toEqual(['late']);
    expect(ids(calendar.billsOutside)).toEqual(['salary']);
    expect(cell(calendar, '2026-12-30').entries).toMatchObject([{ amount: 100 }]);
  });

  it('starts the grid on the monday before a period that begins on a sunday', () => {
    const calendar = buildCalendar(input({ periodStart: '2026-12-06' }));

    expect(calendar.weeks[0]![0]!.day).toBe('2026-11-30');
    expect(calendar.weeks[0]![6]).toMatchObject({ day: '2026-12-06', inRange: true });
    expect(cell(calendar, '2026-12-05').inRange).toBe(false);
  });
});

describe('spentByDay', () => {
  it('adds only expenses per day, in either list shape', () => {
    const rows = [
      { type: 'expense', amount: 100, date: '2026-12-07T03:00:00.000Z' },
      { type: 'expense', amount: 50, date: '2026-12-07T15:00:00.000Z' },
      { type: 'income', amount: 999, date: '2026-12-07T03:00:00.000Z' },
    ];

    expect(spentByDay({ data: { data: rows } }).get('2026-12-07')).toBe(150);
    expect(spentByDay({ data: rows }).get('2026-12-07')).toBe(150);
    expect(spentByDay(undefined).size).toBe(0);
  });

  it('counts a purchase near midnight on the day in São Paulo', () => {
    const rows = [{ type: 'expense', amount: 10, date: '2026-12-08T02:00:00.000Z' }];

    expect(spentByDay({ data: rows }).get('2026-12-07')).toBe(10);
  });
});

describe('describeCell', () => {
  it('describes a cell in words', () => {
    const calendar = buildCalendar(input({ spentByDay: new Map([['2026-12-07', 46000]]) }));

    expect(describeCell(cell(calendar, '2026-12-07'))).toMatch(
      /7 de dezembro, R\$\s?460,00 gastos/
    );
  });

  it('says in words everything the cell shows with color', () => {
    const calendar = buildCalendar(
      input({
        events: [event('2026-12-20', 700), event('2026-12-25', 5000, 'income')],
        bills: [
          { ...dueOn('Nubank', '2026-12-29'), payment: { paidAt: '', source: 'manual' } },
          dueOn('Inter', '2026-12-29'),
        ],
      })
    );
    const words = (day: string) => describeCell(cell(calendar, day)).replace(/\s/g, ' ');

    expect(words('2026-12-10')).toBe('10 de dezembro, sem extrato');
    expect(words('2026-12-25')).toBe(
      '25 de dezembro, hoje, entra R$ 50,00, sai R$ 7,00, com pendente'
    );
    expect(words('2026-12-29')).toBe('29 de dezembro, fatura Nubank paga, fatura Inter');
    expect(words('2027-01-05')).toBe('5 de janeiro, salário');
  });
});
