import type { TransactionListItem } from '@/api/generated';

export const transactionItem = (
  changes: Partial<TransactionListItem> = {}
): TransactionListItem => ({
  id: 't1',
  type: 'expense',
  title: 'LOJA AZUL',
  displayTitle: 'Loja Azul',
  amount: 12990,
  description: null,
  date: '2026-12-04T03:00:00.000Z',
  periodId: 'p1',
  recurringTransactionId: null,
  accountId: 'a1',
  createdAt: '2026-12-04T03:00:00.000Z',
  updatedAt: '2026-12-04T03:00:00.000Z',
  category: { id: 'c1', name: 'Compras' },
  paymentMethod: null,
  installment: null,
  billDueDate: null,
  tags: [],
  ...changes,
});
