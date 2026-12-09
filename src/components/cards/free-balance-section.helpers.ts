import { FN_UTILS_DATE } from '@/lib/date';
import { differenceInCalendarDays } from 'date-fns';

export const daysUntilNextPayment = (until: string, today: Date) =>
  differenceInCalendarDays(
    FN_UTILS_DATE.toBusinessZoned(until),
    FN_UTILS_DATE.toBusinessZoned(today)
  );

export const describePerDay = (total: number, days: number) => {
  if (total <= 0 || days < 1) return null;
  return { perDay: total / days, daysLabel: days === 1 ? 'falta 1 dia' : `faltam ${days} dias` };
};
