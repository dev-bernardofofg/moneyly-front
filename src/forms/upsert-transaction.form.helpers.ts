import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_STRING } from '@/lib/string';
import { Transaction } from '@/api/generated';
import type { UpsertTransactionFormValues } from '@/types/schemas.type';

export const transactionToFormValues = (transaction: Transaction): UpsertTransactionFormValues => {
  let category = '';
  if (transaction.category?.id != null) category = transaction.category.id;
  let description = '';
  if (transaction.description != null) description = transaction.description;

  return {
    title: transaction.title,
    type: transaction.type as 'income' | 'expense',
    amount: FN_UTILS_STRING.formatCentsToMoneyInput(transaction.amount),
    category,
    accountId: transaction.accountId,
    description,
    date: FN_UTILS_DATE.formatInBusinessTZ(transaction.date, 'yyyy-MM-dd'),
  };
};
