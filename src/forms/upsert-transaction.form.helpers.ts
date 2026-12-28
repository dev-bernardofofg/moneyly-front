import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_STRING } from '@/lib/string';
import type { RecurringTransaction, Transaction, TransactionListItem } from '@/api/generated';
import type { ISalaryChoice } from '@/types/forms.type';
import type { UpsertTransactionFormValues } from '@/types/schemas.type';

// Mesma regra do back: a entrada mensal ativa de maior valor é o salário.
export const pickSalaryRecurrence = (
  recurrences: RecurringTransaction[]
): RecurringTransaction | undefined =>
  recurrences
    .filter(
      ({ isActive, type, frequency }) => isActive && type === 'income' && frequency === 'monthly'
    )
    .sort((a, b) => b.amount - a.amount)[0];

// undefined = não mexe no vínculo. Outra recorrência ligada à transação fica como está.
export const isSalaryTransaction = (
  transaction: Pick<Transaction, 'recurringTransactionId'>,
  salaryId: string | undefined
) => salaryId !== undefined && transaction.recurringTransactionId === salaryId;

export const salaryLinkOf = (
  { type, isSalary }: ISalaryChoice,
  transaction: Pick<Transaction, 'recurringTransactionId'>,
  salaryId: string | undefined
): string | null | undefined => {
  if (!salaryId) return undefined;
  if (type === 'income' && isSalary) return salaryId;
  if (isSalaryTransaction(transaction, salaryId)) return null;
  return undefined;
};

export const transactionToFormValues = (
  transaction: TransactionListItem
): UpsertTransactionFormValues => {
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
    tags: transaction.tags,
    date: FN_UTILS_DATE.formatInBusinessTZ(transaction.date, 'yyyy-MM-dd'),
  };
};
