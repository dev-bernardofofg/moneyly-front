import type { RecurringSuggestion, RecurringTransactionListItem } from '@/api/generated';
import type { ICommitment, ICommitmentNames } from '@/types/routes-recurring-transactions.type';
import { describe, expect, it } from 'vitest';
import {
  commitmentTotals,
  describeNext,
  describeWhen,
  sortCommitments,
  suggestionToCommitment,
  toCommitment,
} from './recurring-commitment.helpers';
import { buildCommitmentCalendar, remainingExpense } from './recurring-calendar.helpers';

const today = '2026-12-28';

const names: ICommitmentNames = {
  categoryNames: new Map([['category-1', 'Contas']]),
  accountNames: new Map([
    ['account-1', 'Principal'],
    ['account-2', 'Cartão Azul (cartão)'],
  ]),
  defaultAccountId: 'account-1',
};

const apiItem = (
  changes: Partial<RecurringTransactionListItem> = {}
): RecurringTransactionListItem => ({
  id: 'item-a',
  userId: 'user-1',
  type: 'expense',
  title: 'Item A',
  amount: 10000,
  categoryId: 'category-1',
  accountId: 'account-2',
  frequency: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  startDate: '2026-10-05T03:00:00.000Z',
  totalInstallments: null,
  executedInstallments: 0,
  nextExecution: '2027-01-05T03:00:00.000Z',
  isActive: true,
  description: null,
  idempotencyKey: null,
  statementKey: null,
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
  lastPayment: null,
  ...changes,
});

const commitment = (changes: Partial<ICommitment> = {}): ICommitment => ({
  id: 'item-a',
  type: 'expense',
  title: 'Item A',
  amount: 10000,
  categoryName: 'Contas',
  accountName: 'Principal',
  frequency: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  startDay: '2026-10-05',
  nextDay: '2027-01-05',
  paidDay: null,
  paidOn: null,
  remaining: null,
  isActive: true,
  ...changes,
});

describe('toCommitment', () => {
  it('turns the API item into days and names', () => {
    expect(toCommitment(apiItem(), names)).toEqual(
      commitment({ accountName: 'Cartão Azul (cartão)' })
    );
  });

  it('reads the day in São Paulo', () => {
    const item = apiItem({ nextExecution: '2027-01-05T02:00:00.000Z' });
    expect(toCommitment(item, names).nextDay).toBe('2027-01-04');
  });

  it('uses the default account when the item has none', () => {
    expect(toCommitment(apiItem({ accountId: null }), names).accountName).toBe('Principal');
  });

  it('leaves the names empty while they are unknown', () => {
    const unknown: ICommitmentNames = { categoryNames: new Map(), accountNames: new Map() };
    expect(toCommitment(apiItem({ accountId: null }), unknown)).toMatchObject({
      categoryName: '',
      accountName: '',
    });
  });

  it('starts at nextDay when there is no start date', () => {
    expect(toCommitment(apiItem({ startDate: null }), names).startDay).toBe('2027-01-05');
  });

  it('keeps the occurrence day and the payment day apart', () => {
    const item = apiItem({
      lastPayment: {
        occurrenceDate: '2027-01-05T03:00:00.000Z',
        date: '2027-01-02T15:00:00.000Z',
        amount: 10000,
      },
    });
    expect(toCommitment(item, names)).toMatchObject({
      paidDay: '2027-01-05',
      paidOn: '2027-01-02',
    });
  });

  it('counts the installments left', () => {
    const item = apiItem({ totalInstallments: 12, executedInstallments: 3 });
    expect(toCommitment(item, names).remaining).toBe(9);
  });
});

describe('suggestionToCommitment', () => {
  const suggestion: RecurringSuggestion = {
    key: 'item b',
    type: 'expense',
    title: 'Item B',
    amount: 2500,
    minAmount: 2500,
    maxAmount: 2500,
    categoryId: 'category-1',
    accountId: 'account-1',
    frequency: 'monthly',
    dayOfMonth: 13,
    dayOfWeek: null,
    occurrences: 2,
    lastDate: '2026-12-13T15:00:00.000Z',
    isMissing: false,
    isSuggested: true,
  };

  it('starts at the last charge', () => {
    expect(suggestionToCommitment(suggestion, names)).toEqual(
      commitment({
        id: 'expense:item b',
        title: 'Item B',
        amount: 2500,
        dayOfMonth: 13,
        startDay: '2026-12-13',
        nextDay: '2026-12-13',
        paidDay: '2026-12-13',
        paidOn: '2026-12-13',
      })
    );
  });

  it('leaves a charge made today out of what is still to go out', () => {
    const charged = { ...suggestion, dayOfMonth: 28, lastDate: '2026-12-28T15:00:00.000Z' };
    const weeks = buildCommitmentCalendar({
      items: [suggestionToCommitment(charged, names)],
      from: '2026-12-05',
      through: '2027-01-04',
      today,
    });
    expect(remainingExpense(weeks)).toBe(0);
  });

  // O cadastro só liga saída mensal: nas outras a prévia não pode dizer que está paga.
  it.each([
    { type: 'income' },
    { frequency: 'weekly' },
    { frequency: 'yearly' },
  ] as Partial<RecurringSuggestion>[])('does not mark %o as paid', (changes) => {
    expect(suggestionToCommitment({ ...suggestion, ...changes }, names)).toMatchObject({
      paidDay: null,
      paidOn: null,
    });
  });
});

describe('commitmentTotals', () => {
  const income = commitment({ id: 'salary', type: 'income', amount: 500000 });

  it('says how much of the income is committed', () => {
    const items = [income, commitment({ amount: 200000 })];
    expect(commitmentTotals(items)).toEqual({
      income: 500000,
      expense: 200000,
      left: 300000,
      pct: 40,
    });
  });

  it('has no percentage without income', () => {
    expect(commitmentTotals([commitment()])).toMatchObject({ pct: null, left: -10000 });
  });

  it('adds the monthly equivalent of the active items only', () => {
    const items = [
      commitment({ frequency: 'weekly', amount: 1200 }),
      commitment({ frequency: 'yearly', amount: 12000 }),
      commitment({ isActive: false }),
    ];
    expect(commitmentTotals(items).expense).toBe(6200);
  });
});

describe('describeWhen', () => {
  it.each([
    [{}, 'Todo dia 5'],
    [{ dayOfMonth: null }, 'Todo dia 5'],
    [{ frequency: 'daily' }, 'Todo dia'],
    [{ frequency: 'weekly', dayOfWeek: 1 }, 'Toda segunda'],
    [{ frequency: 'weekly', dayOfWeek: 6 }, 'Todo sábado'],
    [{ frequency: 'weekly', dayOfWeek: 0 }, 'Todo domingo'],
    [{ frequency: 'weekly', nextDay: '2027-01-01' }, 'Toda sexta'],
    [{ frequency: 'yearly', nextDay: '2027-03-05' }, 'Todo 5 de março'],
    [{ frequency: 'yearly', dayOfMonth: null, nextDay: '2027-03-09' }, 'Todo 9 de março'],
  ] as [Partial<ICommitment>, string][])('%o reads %s', (changes, words) => {
    expect(describeWhen(commitment(changes))).toBe(words);
  });
});

describe('describeNext', () => {
  it.each([
    [{ nextDay: '2026-12-28' }, 'hoje'],
    [{ nextDay: '2026-12-29' }, 'amanhã'],
    [{ nextDay: '2027-01-05' }, '05/01, em 8 dias'],
    [{ nextDay: '2026-12-26' }, '26/12'],
    [{ isActive: false }, 'pausada'],
    [{ nextDay: '2027-01-05', paidDay: '2027-01-05', paidOn: '2026-12-04' }, 'paga em 04/12'],
    [{ nextDay: '2027-01-05', paidDay: '2026-12-05', paidOn: '2026-12-04' }, '05/01, em 8 dias'],
    [{ isActive: false, paidDay: '2027-01-05', paidOn: '2026-12-04' }, 'pausada'],
  ] as [Partial<ICommitment>, string][])('%o reads %s', (changes, words) => {
    expect(describeNext(commitment(changes), today)).toBe(words);
  });
});

describe('sortCommitments', () => {
  it('lists income first, then by next day, with the paused ones last in each group', () => {
    const items = [
      commitment({ id: 'late', nextDay: '2027-01-20' }),
      commitment({ id: 'off', nextDay: '2026-12-29', isActive: false }),
      commitment({ id: 'soon', nextDay: '2026-12-30' }),
      commitment({ id: 'pay-off', type: 'income', isActive: false }),
      commitment({ id: 'pay', type: 'income', nextDay: '2027-01-25' }),
    ];
    expect(sortCommitments(items).map(({ id }) => id)).toEqual([
      'pay',
      'pay-off',
      'soon',
      'late',
      'off',
    ]);
    expect(items[0]!.id).toBe('late');
  });
});
