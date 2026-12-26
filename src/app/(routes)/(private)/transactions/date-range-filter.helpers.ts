import { shiftMonth } from '@/components/forms/base-date-picker.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IDateRange } from '@/types/routes-transactions.type';
import { format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { DATE_RANGE_PATTERN } from './transaction.constant';

export const dateRangeLabel = ({ from, to }: IDateRange): string => {
  const start = FN_UTILS_DATE.formatDay(from, DATE_RANGE_PATTERN);
  if (from === to) return start;
  return `${start} – ${FN_UTILS_DATE.formatDay(to, DATE_RANGE_PATTERN)}`;
};

export const toCalendarRange = (range?: IDateRange): DateRange | undefined => {
  if (!range) return undefined;
  return { from: parseISO(range.from), to: parseISO(range.to) };
};

// Vazio enquanto falta a data final.
export const toDateRange = ({ from, to }: DateRange): IDateRange | undefined => {
  if (!from || !to) return undefined;
  return { from: format(from, 'yyyy-MM-dd'), to: format(to, 'yyyy-MM-dd') };
};

// Transação quase sempre é do passado: com dois meses e sem intervalo, abre no anterior e no atual.
export const firstVisibleMonth = (months: number, range?: IDateRange): Date => {
  if (range) return parseISO(range.from);
  return shiftMonth(parseISO(FN_UTILS_DATE.today()), 1 - months);
};
