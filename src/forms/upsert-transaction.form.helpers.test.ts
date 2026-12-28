import type { RecurringTransaction, TransactionListItem } from '@/api/generated';
import { describe, expect, it } from 'vitest';
import {
  isSalaryTransaction,
  pickSalaryRecurrence,
  salaryLinkOf,
  transactionToFormValues,
} from './upsert-transaction.form.helpers';

const SALARY = '77777777-7777-7777-7777-777777777777';
const OTHER = '66666666-6666-6666-6666-666666666666';

const recurrence = (id: string, overrides: Partial<RecurringTransaction> = {}) =>
  ({
    id,
    type: 'income',
    amount: 100000,
    frequency: 'monthly',
    isActive: true,
    ...overrides,
  }) as RecurringTransaction;

const transaction = (overrides: Partial<TransactionListItem> = {}) =>
  ({
    id: 't1',
    title: 'Pix recebido',
    type: 'income',
    amount: 944000,
    accountId: 'a1',
    category: { id: 'c1', name: 'Renda' },
    description: null,
    date: '2026-12-04T03:00:00.000Z',
    recurringTransactionId: null,
    tags: ['viagem'],
    ...overrides,
  }) as TransactionListItem;

describe('pickSalaryRecurrence', () => {
  it('picks the largest active monthly income', () => {
    const list = [
      recurrence('small'),
      recurrence(SALARY, { amount: 600000 }),
      recurrence('inactive', { amount: 900000, isActive: false }),
      recurrence('expense', { amount: 900000, type: 'expense' }),
      recurrence('weekly', { amount: 900000, frequency: 'weekly' }),
    ];

    expect(pickSalaryRecurrence(list)?.id).toBe(SALARY);
  });

  it('finds no salary without a monthly income', () => {
    expect(pickSalaryRecurrence([recurrence('rent', { type: 'expense' })])).toBeUndefined();
  });
});

describe('isSalaryTransaction', () => {
  it('tells the income that is linked to the salary recurrence', () => {
    const linked = transaction({ recurringTransactionId: SALARY });

    expect(isSalaryTransaction(linked, SALARY)).toBe(true);
    expect(isSalaryTransaction(transaction(), SALARY)).toBe(false);
    expect(isSalaryTransaction(linked, undefined)).toBe(false);
  });
});

describe('salaryLinkOf', () => {
  const income = { type: 'income' as const, isSalary: true };

  it('links the income to the salary when the box is checked', () => {
    expect(salaryLinkOf(income, transaction(), SALARY)).toBe(SALARY);
  });

  it('clears the link when the box is unchecked on a salary', () => {
    const linked = transaction({ recurringTransactionId: SALARY });

    expect(salaryLinkOf({ ...income, isSalary: false }, linked, SALARY)).toBeNull();
  });

  it('leaves the transaction alone when nothing about the salary changed', () => {
    expect(salaryLinkOf({ ...income, isSalary: false }, transaction(), SALARY)).toBeUndefined();
    expect(
      salaryLinkOf(
        { ...income, isSalary: false },
        transaction({ recurringTransactionId: OTHER }),
        SALARY
      )
    ).toBeUndefined();
  });

  it('never links an expense, and unlinks a salary turned into one', () => {
    const expense = { type: 'expense' as const, isSalary: true };

    expect(salaryLinkOf(expense, transaction(), SALARY)).toBeUndefined();
    expect(
      salaryLinkOf(expense, transaction({ recurringTransactionId: SALARY }), SALARY)
    ).toBeNull();
  });

  it('does nothing without a salary recurrence', () => {
    expect(salaryLinkOf(income, transaction(), undefined)).toBeUndefined();
  });
});

describe('transactionToFormValues', () => {
  it('fills the form with the money mask and the São Paulo day', () => {
    expect(transactionToFormValues(transaction({ date: '2026-12-05T02:00:00.000Z' }))).toEqual({
      title: 'Pix recebido',
      type: 'income',
      amount: '9.440,00',
      category: 'c1',
      accountId: 'a1',
      description: '',
      tags: ['viagem'],
      date: '2026-12-04',
    });
  });

  it('leaves category empty when the transaction has none', () => {
    expect(transactionToFormValues(transaction({ category: undefined })).category).toBe('');
  });
});
