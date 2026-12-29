import type { RecurringTransaction } from '@/api/generated';
import { MONTHS_PER_YEAR } from './recurring-transaction.constant';

const DAY_OF_WEEK_LABELS: Record<number, string> = {
  0: 'Dom',
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
};

const FREQUENCY_LABELS: Record<string, string> = {
  daily: 'Diária',
  weekly: 'Semanal',
  monthly: 'Mensal',
  yearly: 'Anual',
};

export function formatFrequency(
  frequency: string,
  dayOfWeek?: number | null,
  dayOfMonth?: number | null
): string {
  let base = frequency;
  if (FREQUENCY_LABELS[frequency] != null) base = FREQUENCY_LABELS[frequency];
  if (frequency === 'weekly' && dayOfWeek != null) {
    let day: string | number = dayOfWeek;
    if (DAY_OF_WEEK_LABELS[dayOfWeek] != null) day = DAY_OF_WEEK_LABELS[dayOfWeek];
    return `${base} (${day})`;
  }
  if (frequency === 'monthly' && dayOfMonth != null) {
    return `${base} (dia ${dayOfMonth})`;
  }
  return base;
}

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

export function sortByType(items: RecurringTransaction[]): RecurringTransaction[] {
  const incomes = items.filter((item) => item.type === 'income');
  const expenses = items.filter((item) => item.type !== 'income');
  return [...incomes, ...expenses];
}
