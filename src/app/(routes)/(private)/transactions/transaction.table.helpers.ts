import type { TransactionListItem } from '@/api/generated';
import { FN_UTILS_DATE } from '@/lib/date';
import type { ICategoryStyle } from '@/types/routes-transactions.type';
import { ptBR } from 'date-fns/locale';
import {
  CATEGORY_STYLES,
  DAY_PATTERN,
  DEFAULT_CATEGORY_STYLE,
  PAYMENT_METHOD_LABELS,
} from './transaction.table.constant';

export const dayLabel = (date: string): string => {
  const isCurrentYear =
    FN_UTILS_DATE.businessDay(date).slice(0, 4) === FN_UTILS_DATE.today().slice(0, 4);
  if (isCurrentYear) return FN_UTILS_DATE.formatInBusinessTZ(date, DAY_PATTERN, ptBR);
  return FN_UTILS_DATE.formatInBusinessTZ(date, `${DAY_PATTERN} yyyy`, ptBR);
};

export const weekdayLabel = (date: string): string =>
  FN_UTILS_DATE.formatInBusinessTZ(date, 'EEE', ptBR).slice(0, 3);

export const isSameDay = (a: TransactionListItem, b: TransactionListItem | undefined): boolean =>
  b != null && FN_UTILS_DATE.businessDay(a.date) === FN_UTILS_DATE.businessDay(b.date);

export const repeatedDayIds = (rows: TransactionListItem[]): Set<string> =>
  new Set(rows.filter((row, index) => isSameDay(row, rows[index - 1])).map(({ id }) => id));

export const paymentLabel = ({
  billDueDate,
  paymentMethod,
}: TransactionListItem): string | null => {
  if (billDueDate)
    return `fatura ${FN_UTILS_DATE.formatInBusinessTZ(billDueDate, DAY_PATTERN, ptBR)}`;
  if (paymentMethod) return PAYMENT_METHOD_LABELS[paymentMethod];
  return null;
};

export const installmentLabel = ({ installment }: TransactionListItem): string | null => {
  if (!installment) return null;
  return `${installment.number} de ${installment.total}`;
};

export const categoryStyle = (name: string): ICategoryStyle => {
  const style = CATEGORY_STYLES.get(name);
  if (!style) return DEFAULT_CATEGORY_STYLE;
  return style;
};
