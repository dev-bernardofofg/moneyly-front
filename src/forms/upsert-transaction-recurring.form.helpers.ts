import type { RecurringTransaction } from '@/api/generated';
import { FN_UTILS_STRING } from '@/lib/string';
import type { UpsertTransactionRecurringFormValues } from '@/types/schemas.type';
import {
  INSTALLMENTS_HINT_CREATE,
  INSTALLMENTS_HINT_LOCKED,
} from './upsert-transaction-recurring.form.constant';

// No PUT, undefined significa "não mexer": só '' limpa a descrição.
export const recurringDescription = (value: string | undefined, isEditing: boolean) => {
  if (!isEditing) return value || undefined;
  if (value) return value;
  return '';
};

export const installmentsHint = (recurringTransaction?: RecurringTransaction) => {
  if (recurringTransaction?.totalInstallments != null) return INSTALLMENTS_HINT_LOCKED;
  return INSTALLMENTS_HINT_CREATE;
};

export const buildSharedPayload = (
  data: UpsertTransactionRecurringFormValues,
  isEditing: boolean
) => ({
  title: data.title,
  amount: FN_UTILS_STRING.formatMoneyInputToCents(data.amount),
  categoryId: data.categoryId,
  accountId: data.accountId || null,
  frequency: data.frequency,
  description: recurringDescription(data.description, isEditing),
  dayOfWeek: data.frequency === 'weekly' ? Number(data.dayOfWeek) : undefined,
  dayOfMonth: data.frequency === 'monthly' ? Number(data.dayOfMonth) : undefined,
  totalInstallments: data.totalInstallments ? Number(data.totalInstallments) : undefined,
});
