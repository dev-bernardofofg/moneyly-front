import type { RecurringSuggestion, RecurringTransactionListItem } from '@/api/generated';
import { FN_UTILS_DATE } from '@/lib/date';
import type {
  ICommitment,
  ICommitmentNames,
  ICommitmentTotals,
  IRecurringRow,
} from '@/types/routes-recurring-transactions.type';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { monthDayOf, weekDayOf } from './recurring-calendar.helpers';
import {
  EVERY_DAY,
  EVERY_WEEKDAY,
  MONTHLY_WORDS,
  NEXT_DAY_PATTERN,
  NEXT_WORDS,
  YEARLY_MONTH_PATTERN,
  YEARLY_WORDS,
} from './recurring-transaction.constant';
import { monthlyEquivalent } from './recurring-transaction.utils';

const nameOf = (names: Map<string, string>, id: string | undefined) => {
  if (!id) return '';
  return names.get(id) || '';
};

export const toCommitment = (
  item: RecurringTransactionListItem,
  names: ICommitmentNames
): ICommitment => {
  let accountId = names.defaultAccountId;
  if (item.accountId) accountId = item.accountId;

  const nextDay = FN_UTILS_DATE.businessDay(item.nextExecution);
  let startDay = nextDay;
  if (item.startDate) startDay = FN_UTILS_DATE.businessDay(item.startDate);

  let paidDay: string | null = null;
  let paidOn: string | null = null;
  if (item.lastPayment) {
    paidDay = FN_UTILS_DATE.businessDay(item.lastPayment.occurrenceDate);
    paidOn = FN_UTILS_DATE.businessDay(item.lastPayment.date);
  }

  let remaining: number | null = null;
  if (item.totalInstallments !== null) {
    remaining = item.totalInstallments - item.executedInstallments;
  }

  return {
    id: item.id,
    type: item.type,
    title: item.title,
    amount: item.amount,
    categoryName: nameOf(names.categoryNames, item.categoryId),
    accountName: nameOf(names.accountNames, accountId),
    frequency: item.frequency,
    dayOfMonth: item.dayOfMonth,
    dayOfWeek: item.dayOfWeek,
    startDay,
    nextDay,
    paidDay,
    paidOn,
    remaining,
    isActive: item.isActive,
  };
};

export const suggestionToCommitment = (
  suggestion: RecurringSuggestion,
  names: ICommitmentNames
): ICommitment => {
  const lastDay = FN_UTILS_DATE.businessDay(suggestion.lastDate);
  // O cadastro liga a última cobrança só em saída mensal: a prévia já a conta como paga.
  let paidDay: string | null = null;
  if (suggestion.type === 'expense' && suggestion.frequency === 'monthly') paidDay = lastDay;
  return {
    id: `${suggestion.type}:${suggestion.key}`,
    type: suggestion.type,
    title: suggestion.title,
    amount: suggestion.amount,
    categoryName: nameOf(names.categoryNames, suggestion.categoryId),
    accountName: nameOf(names.accountNames, suggestion.accountId),
    frequency: suggestion.frequency,
    dayOfMonth: suggestion.dayOfMonth,
    dayOfWeek: suggestion.dayOfWeek,
    startDay: lastDay,
    nextDay: lastDay,
    paidDay,
    paidOn: paidDay,
    remaining: null,
    isActive: true,
  };
};

export const commitmentTotals = (items: ICommitment[]): ICommitmentTotals => {
  let income = 0;
  let expense = 0;
  for (const { type, amount, frequency, isActive } of items) {
    if (!isActive) continue;
    const monthly = monthlyEquivalent(amount, frequency);
    if (type === 'income') income += monthly;
    else expense += monthly;
  }

  let pct: number | null = null;
  if (income > 0) pct = Math.round((expense / income) * 100);
  return { income, expense, left: income - expense, pct };
};

export const describeWhen = (item: ICommitment): string => {
  if (item.frequency === 'daily') return EVERY_DAY;
  if (item.frequency === 'weekly') return EVERY_WEEKDAY[weekDayOf(item)]!;
  if (item.frequency === 'monthly') return `${MONTHLY_WORDS.every} ${monthDayOf(item)}`;
  const month = format(parseISO(item.nextDay), YEARLY_MONTH_PATTERN, { locale: ptBR });
  return `${YEARLY_WORDS.every} ${monthDayOf(item)} ${YEARLY_WORDS.of} ${month}`;
};

export const describeNext = (item: ICommitment, today: string): string => {
  if (!item.isActive) return NEXT_WORDS.paused;
  if (item.paidOn && item.paidDay === item.nextDay) {
    return `${NEXT_WORDS.paidOn} ${FN_UTILS_DATE.formatDay(item.paidOn, NEXT_DAY_PATTERN)}`;
  }

  const wait = differenceInCalendarDays(parseISO(item.nextDay), parseISO(today));
  if (wait === 0) return NEXT_WORDS.today;
  if (wait === 1) return NEXT_WORDS.tomorrow;

  const day = FN_UTILS_DATE.formatDay(item.nextDay, NEXT_DAY_PATTERN);
  // nextDay vencido (o cron ainda não andou): contar dias daria número negativo.
  if (wait < 0) return day;
  return `${day}, ${NEXT_WORDS.in} ${wait} ${NEXT_WORDS.days}`;
};

const groupRank = ({ type, isActive }: ICommitment) => {
  let rank = 0;
  if (type === 'expense') rank += 2;
  if (!isActive) rank += 1;
  return rank;
};

export const sortCommitments = <T extends ICommitment>(items: T[]): T[] =>
  [...items].sort(
    (first, second) =>
      groupRank(first) - groupRank(second) || first.nextDay.localeCompare(second.nextDay)
  );

export const toRecurringRows = (
  items: RecurringTransactionListItem[],
  names: ICommitmentNames
): IRecurringRow[] =>
  sortCommitments(items.map((source) => ({ ...toCommitment(source, names), source })));
