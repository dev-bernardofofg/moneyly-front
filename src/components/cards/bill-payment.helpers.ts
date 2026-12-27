import { FN_UTILS_DATE } from '@/lib/date';
import { DUE_DATE_PATTERN } from './bill-payment.constant';

// `dueDay` já é o dia em São Paulo (yyyy-MM-dd).
export const describePaidBill = (name: string, dueDay: string): string =>
  `${name}, vencimento ${FN_UTILS_DATE.formatDay(dueDay, DUE_DATE_PATTERN)}`;
