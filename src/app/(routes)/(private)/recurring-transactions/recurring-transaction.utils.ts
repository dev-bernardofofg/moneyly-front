import type { RecurringTransaction } from '@/api/generated';
import { MONTHS_PER_YEAR, TABLE_WORDS } from './recurring-transaction.constant';

const WEEKS_PER_YEAR = 52;
const DAYS_PER_YEAR = 365;

export function monthlyEquivalent(amount: number, frequency: string): number {
  if (frequency === 'daily') return Math.round((amount * DAYS_PER_YEAR) / MONTHS_PER_YEAR);
  if (frequency === 'weekly') return Math.round((amount * WEEKS_PER_YEAR) / MONTHS_PER_YEAR);
  if (frequency === 'yearly') return Math.round(amount / MONTHS_PER_YEAR);
  return amount;
}

// Parcelada concluída: transações já materializadas. O back rejeita editar/reativar (409).
export function isCompletedInstallment(item: RecurringTransaction): boolean {
  return item.totalInstallments != null && item.executedInstallments >= item.totalInstallments;
}

// A parcela que vem a seguir; concluída fica na última.
export function describeInstallment(item: RecurringTransaction): string | null {
  if (item.totalInstallments === null) return null;
  const next = Math.min(item.executedInstallments + 1, item.totalInstallments);
  return `${TABLE_WORDS.installment} ${next} ${TABLE_WORDS.of} ${item.totalInstallments}`;
}
