import type { ICommitment } from '@/types/routes-recurring-transactions.type';
import { describe, expect, it } from 'vitest';
import {
  buildCommitmentCalendar,
  nextIncomeDay,
  occurrenceDays,
  remainingExpense,
} from './recurring-calendar.helpers';

const today = '2026-12-28';
const from = '2026-12-05';
const through = '2027-01-04';

const commitment = (changes: Partial<ICommitment> = {}): ICommitment => ({
  id: 'item-a',
  type: 'expense',
  title: 'Item A',
  amount: 10000,
  categoryName: 'Contas',
  accountName: 'Principal',
  frequency: 'monthly',
  dayOfMonth: 4,
  dayOfWeek: null,
  startDay: '2026-01-04',
  nextDay: '2027-01-04',
  paidDay: null,
  paidOn: null,
  remaining: null,
  isActive: true,
  ...changes,
});

const weekly = (changes: Partial<ICommitment> = {}) =>
  commitment({
    frequency: 'weekly',
    dayOfMonth: null,
    dayOfWeek: 1,
    startDay: '2026-01-05',
    nextDay: '2026-12-28',
    ...changes,
  });

describe('occurrenceDays', () => {
  it('cuts day 31 to the end of a shorter month, once', () => {
    const item = commitment({ dayOfMonth: 31, startDay: '2026-01-31', nextDay: '2026-12-31' });
    expect(occurrenceDays(item, '2026-11-05', '2026-12-04')).toEqual(['2026-11-30']);
  });

  it('returns to day 31 after a month that cut it', () => {
    const item = commitment({ dayOfMonth: 31, startDay: '2026-11-30', nextDay: '2026-11-30' });
    expect(occurrenceDays(item, '2026-11-01', '2027-02-28')).toEqual([
      '2026-11-30',
      '2026-12-31',
      '2027-01-31',
      '2027-02-28',
    ]);
  });

  it('places a monthly day 4 in the next month of the period', () => {
    expect(occurrenceDays(commitment(), from, through)).toEqual(['2027-01-04']);
  });

  it('places a weekly item on every Monday', () => {
    expect(occurrenceDays(weekly(), from, through)).toEqual([
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
      '2027-01-04',
    ]);
  });

  it('uses the weekday and the day of nextDay when the API sends none', () => {
    expect(occurrenceDays(weekly({ dayOfWeek: null }), '2026-12-27', '2027-01-04')).toEqual([
      '2026-12-28',
      '2027-01-04',
    ]);
    const item = commitment({ dayOfMonth: null, nextDay: '2026-12-10' });
    expect(occurrenceDays(item, from, '2027-01-31')).toEqual(['2026-12-10', '2027-01-10']);
  });

  it('places a daily item on every day', () => {
    const item = commitment({ frequency: 'daily', dayOfMonth: null, nextDay: today });
    expect(occurrenceDays(item, '2026-12-27', '2026-12-30')).toEqual([
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
    ]);
  });

  it('takes the month of a yearly item from nextDay', () => {
    const item = commitment({
      frequency: 'yearly',
      dayOfMonth: 10,
      startDay: '2025-12-10',
      nextDay: '2027-12-10',
    });
    expect(occurrenceDays(item, '2027-01-01', '2027-11-30')).toEqual([]);
    expect(occurrenceDays(item, '2026-01-01', '2027-12-31')).toEqual(['2026-12-10', '2027-12-10']);
  });

  it('never returns a day before startDay', () => {
    const item = weekly({ startDay: '2026-12-21' });
    expect(occurrenceDays(item, from, '2026-12-28')).toEqual(['2026-12-21', '2026-12-28']);
  });

  it('returns nothing when the start is after the period', () => {
    const item = commitment({ startDay: '2027-02-04', nextDay: '2027-02-04' });
    expect(occurrenceDays(item, from, through)).toEqual([]);
  });

  it('cuts the second Monday when one installment is left, keeping the past ones', () => {
    expect(occurrenceDays(weekly({ remaining: 1 }), from, through)).toEqual([
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
    ]);
  });

  it('spends the installments on occurrences before the range too', () => {
    const item = weekly({ remaining: 2 });
    expect(occurrenceDays(item, '2027-01-05', '2027-01-31')).toEqual([]);
  });

  // O back prevê o próprio nextExecution, mesmo fora do dia fixo (início futuro).
  it('keeps nextDay even when it is off the fixed day', () => {
    const item = commitment({
      frequency: 'yearly',
      dayOfMonth: 20,
      startDay: '2026-12-10',
      nextDay: '2026-12-10',
    });
    expect(occurrenceDays(item, from, through)).toEqual(['2026-12-10']);
  });
});

describe('buildCommitmentCalendar', () => {
  const build = (items: ICommitment[]) => buildCommitmentCalendar({ items, from, through, today });
  const cellOf = (items: ICommitment[], day: string) =>
    build(items)
      .flat()
      .find((cell) => cell.day === day)!;

  it('returns whole weeks from Monday to Sunday', () => {
    const weeks = build([]);
    expect(weeks).toHaveLength(6);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0]![0]!.day).toBe('2026-11-30');
    expect(weeks.at(-1)!.at(-1)!.day).toBe('2027-01-10');
  });

  it('leaves the days outside the period empty', () => {
    const outside = cellOf([weekly()], '2026-11-30');
    expect(outside).toMatchObject({ inRange: false, entries: [], expense: 0, income: 0 });
  });

  it('flags the past and today', () => {
    expect(cellOf([], '2026-12-27')).toMatchObject({ isPast: true, isToday: false });
    expect(cellOf([], today)).toMatchObject({ isPast: false, isToday: true });
  });

  it('adds up what comes in and goes out on a day', () => {
    const items = [
      commitment(),
      commitment({ id: 'item-b', amount: 2500 }),
      commitment({ id: 'item-c', type: 'income', amount: 500000 }),
    ];
    const cell = cellOf(items, '2027-01-04');
    expect(cell).toMatchObject({ expense: 12500, income: 500000 });
    expect(cell.entries.map(({ commitment: item }) => item.id)).toEqual([
      'item-a',
      'item-b',
      'item-c',
    ]);
  });

  it('marks as paid only the occurrence of paidDay', () => {
    const item = weekly({ paidDay: '2026-12-28' });
    expect(cellOf([item], today).entries[0]!.isPaid).toBe(true);
    expect(cellOf([item], '2027-01-04').entries[0]!.isPaid).toBe(false);
  });

  it('ignores a paused item', () => {
    const weeks = build([weekly({ isActive: false })]);
    expect(weeks.flat().every((cell) => cell.entries.length === 0)).toBe(true);
  });

  it('counts the expenses still to leave, from today on', () => {
    const items = [weekly(), commitment({ id: 'item-b', type: 'income' })];
    expect(remainingExpense(build(items))).toBe(20000);
  });

  it('leaves a paid occurrence out of what is still to leave', () => {
    expect(remainingExpense(build([weekly({ paidDay: '2027-01-04' })]))).toBe(10000);
  });
});

describe('nextIncomeDay', () => {
  const salary = commitment({ id: 'pay', type: 'income', nextDay: '2027-01-04' });

  it('takes the closest day with money coming in, today included', () => {
    const second = commitment({ id: 'other', type: 'income', dayOfMonth: 28, nextDay: today });
    expect(nextIncomeDay([salary], today)).toBe('2027-01-04');
    expect(nextIncomeDay([salary, second], today)).toBe(today);
  });

  it('skips the occurrence already received', () => {
    const received = { ...salary, paidDay: '2027-01-04', paidOn: '2026-12-28' };

    expect(nextIncomeDay([received], today)).toBe('2027-02-04');
  });

  it('ignores expenses and paused incomes', () => {
    expect(nextIncomeDay([commitment(), { ...salary, isActive: false }], today)).toBeNull();
  });
});
