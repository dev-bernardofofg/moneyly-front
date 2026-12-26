import { describe, expect, it } from 'vitest';
import type { DashboardBill } from '@/types/routes-dashboard.type';
import { billItems, splitBillsBySalary } from './card-bills.helpers';

const category = (id: string, name: string, amount: number) => ({ categoryId: id, name, amount });

const INTER = {
  accountId: 'inter',
  name: 'Cartão Inter',
  dueDay: 5,
  dueDate: '2026-10-05T03:00:00.000Z',
  total: 70000,
  categories: [
    category('ride', 'Transporte', 40000),
    category('food', 'Alimentação', 20000),
    category('a', 'A', 4000),
    category('b', 'B', 3000),
    category('c', 'C', 2000),
    category('d', 'D', 1000),
  ],
} as DashboardBill;

const NUBANK = {
  ...INTER,
  accountId: 'nubank',
  name: 'Cartão Nubank',
  dueDay: 10,
  dueDate: '2026-10-10T03:00:00.000Z',
};

describe('card bills helpers', () => {
  it('adds the amount without detail when the bill is above its categories', () => {
    const bill = { ...INTER, total: 100000, categories: [category('food', 'Alimentação', 30000)] };

    expect(billItems(bill).map((item) => [item.name, item.amount])).toEqual([
      ['Alimentação', 30000],
      ['Não detalhado', 70000],
    ]);
  });

  it('lists the biggest categories first and folds the rest into Outras', () => {
    const items = billItems({ ...INTER, categories: [...INTER.categories].reverse() });

    expect(items.map((item) => item.name)).toEqual([
      'Transporte',
      'Alimentação',
      'A',
      'B',
      'C',
      'Outras',
    ]);
    expect(items.at(-1)!.amount).toBe(1000);
  });

  it('puts a bill due on the salary day after the salary, like the Saldo Livre', () => {
    const { before, after } = splitBillsBySalary([NUBANK, INTER], '2026-10-10T03:00:00.000Z');

    expect(before.map((bill) => bill.name)).toEqual(['Cartão Inter']);
    expect(after.map((bill) => bill.name)).toEqual(['Cartão Nubank']);
  });

  it('keeps every bill in due order when there is no salary', () => {
    const undated = { ...INTER, name: 'Sem data', dueDate: null };
    const { before, after } = splitBillsBySalary([undated, NUBANK, INTER], null);

    expect(before.map((bill) => bill.name)).toEqual(['Cartão Inter', 'Cartão Nubank', 'Sem data']);
    expect(after).toEqual([]);
  });
});
