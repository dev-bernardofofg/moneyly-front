import type { Account } from '@/api/generated/types/Account';
import type { Category } from '@/api/generated/types/Category';
import type { RecurringTransaction } from '@/api/generated/types/RecurringTransaction';
import { describe, expect, it } from 'vitest';
import {
  accountShortcut,
  categoryCounts,
  compactMoney,
  monthName,
  overtimeBlocks,
  overtimeDelta,
  recurringShortcut,
  shortcutState,
} from './profile.helpers';

const account = (name: string, extra: Partial<Account> = {}) =>
  ({
    id: name,
    name,
    type: 'checking',
    isActive: true,
    freshness: 'fresh',
    dataThrough: '2026-12-28T15:00:00.000Z',
    ...extra,
  }) as Account;

const late = (name: string, day = '02') =>
  account(name, { freshness: 'stale', dataThrough: `2026-12-${day}T15:00:00.000Z` });

const names = (accounts: Account[]) => accountShortcut(accounts).rows.map((row) => row.name);

describe('accountShortcut', () => {
  it('leaves savings boxes and inactive accounts out', () => {
    const list = [
      account('Conta Alfa'),
      account('Reserva', { type: 'savings' }),
      account('Antiga', { isActive: false }),
    ];

    expect(names(list)).toEqual(['Conta Alfa']);
  });

  it('shows up to three, the late one first', () => {
    const result = accountShortcut([account('Alfa'), account('Beta'), late('Gama')]);

    expect(result.rows.map((row) => row.name)).toEqual(['Gama', 'Alfa', 'Beta']);
    expect(result.rows[0]).toEqual({ id: 'Gama', name: 'Gama', day: '02/12', late: true });
    expect(result.hidden).toBe(0);
  });

  it('cuts to two rows when there are more than three', () => {
    const result = accountShortcut([
      account('Alfa'),
      account('Beta'),
      account('Delta'),
      account('Epsilon'),
      late('Gama'),
    ]);

    expect(result.rows.map((row) => row.name)).toEqual(['Gama', 'Alfa']);
    expect(result).toMatchObject({ hidden: 3, hiddenLate: false });
  });

  it('says when a hidden one is late', () => {
    const result = accountShortcut([
      account('Alfa'),
      account('Beta'),
      late('Gama'),
      late('Delta'),
      late('Epsilon'),
    ]);

    expect(result).toMatchObject({ hidden: 3, hiddenLate: true });
  });

  it('puts the one without a date first, then the oldest, inside each group', () => {
    const list = [
      late('Alfa', '09'),
      late('Beta', '02'),
      account('Sem extrato', { freshness: 'empty', dataThrough: null }),
    ];
    const result = accountShortcut(list);

    expect(result.rows.map((row) => row.name)).toEqual(['Sem extrato', 'Beta', 'Alfa']);
    expect(result.rows[0]).toMatchObject({ day: null, late: true });
  });
});

const recurring = (title: string, extra: Partial<RecurringTransaction> = {}) =>
  ({
    id: title,
    title,
    type: 'expense',
    amount: 10000,
    frequency: 'monthly',
    isActive: true,
    nextExecution: '2027-01-05T15:00:00.000Z',
    ...extra,
  }) as RecurringTransaction;

describe('recurringShortcut', () => {
  const sum = (items: RecurringTransaction[]) =>
    recurringShortcut({ items, total: items.length, hasMore: false });

  it('adds each one by its monthly equivalent and picks the earliest next', () => {
    const result = sum([
      recurring('Feira', { frequency: 'weekly' }),
      recurring('Salário', {
        type: 'income',
        amount: 500000,
        nextExecution: '2027-01-02T15:00:00.000Z',
      }),
    ]);

    expect(result).toEqual({
      count: 2,
      income: 500000,
      expense: 43333,
      next: { title: 'Salário', day: '02/01' },
    });
  });

  it('leaves the paused ones out', () => {
    const result = sum([recurring('Aluguel'), recurring('Academia', { isActive: false })]);

    expect(result).toMatchObject({ count: 1, expense: 10000, income: 0 });
  });

  it('gives no amounts when there is another page', () => {
    const result = recurringShortcut({
      items: [recurring('Aluguel')],
      total: 104,
      hasMore: true,
    });

    expect(result).toEqual({
      count: 104,
      income: null,
      expense: null,
      next: { title: 'Aluguel', day: '05/01' },
    });
  });

  it('has nothing to say about an empty list', () => {
    expect(sum([])).toMatchObject({ count: 0, next: null });
  });
});

const company = (name: string, amount: number) => ({
  companyId: name,
  companyName: name,
  hours: 1,
  amount,
});

describe('overtimeBlocks', () => {
  it('shows up to three companies, biggest first', () => {
    const blocks = overtimeBlocks([company('Beta', 100), company('Alfa', 300)]);

    expect(blocks).toEqual([
      { key: 'Alfa', name: 'Alfa', amount: 300 },
      { key: 'Beta', name: 'Beta', amount: 100 },
    ]);
  });

  it('turns the rest of four into "Outras"', () => {
    const blocks = overtimeBlocks([
      company('Alfa', 400),
      company('Beta', 300),
      company('Gama', 200),
      company('Delta', 100),
    ]);

    expect(blocks.map(({ name, amount }) => [name, amount])).toEqual([
      ['Alfa', 400],
      ['Beta', 300],
      ['Outras', 300],
    ]);
  });
});

describe('overtimeDelta', () => {
  it('says how much the running month passed the previous one', () => {
    expect(overtimeDelta(86250, 75000)).toEqual({ direction: 'up', tone: 'good', text: '15%' });
  });

  it.each([
    [50000, 75000],
    [86250, 0],
    [0, 75000],
    [75000, 75000],
  ])('stays quiet for %i against %i', (current, previous) => {
    expect(overtimeDelta(current, previous)).toBeNull();
  });
});

describe('categoryCounts', () => {
  it('counts the ones without owner as from the app', () => {
    const list = [{ userId: null }, { userId: null }, { userId: 'u1' }] as Category[];

    expect(categoryCounts(list)).toEqual({ own: 1, app: 2 });
  });
});

describe('monthName', () => {
  it('names the month in Portuguese', () => {
    expect(monthName({ month: 11, year: 2026 }, 'MMM')).toBe('nov');
    expect(monthName({ month: 12, year: 2026 }, 'MMMM')).toBe('dezembro');
  });
});

describe('compactMoney', () => {
  it('shortens thousands', () => {
    expect(compactMoney(64000)).toBe('R$ 640');
    expect(compactMoney(650000)).toBe('R$ 6,5 mil');
  });
});

describe('shortcutState', () => {
  const query = { hasData: false, isError: false, isUnanswered: false };

  it('is loading until something is known', () => {
    expect(shortcutState(query)).toBe('loading');
  });

  it('is an error when offline or failed without data', () => {
    expect(shortcutState({ ...query, isUnanswered: true })).toBe('error');
    expect(shortcutState({ ...query, isError: true })).toBe('error');
  });

  it('keeps the data on screen when a refresh fails', () => {
    expect(shortcutState({ ...query, hasData: true, isError: true })).toBe('ready');
  });
});
