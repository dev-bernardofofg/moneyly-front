import { DAYS_PER_WEEK } from '@/constants/calendar.constant';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  ICommitment,
  ICommitmentCalendarInput,
  ICommitmentCell,
  ICommitmentEntry,
} from '@/types/routes-recurring-transactions.type';
import { format, getDate, getDay, getDaysInMonth, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CALENDAR_WORDS,
  CELL_DAY_NAME_PATTERN,
  MONTHS_PER_YEAR,
  PERIOD_DAY_PATTERN,
} from './recurring-transaction.constant';

const weekdayOf = (day: string) => getDay(parseISO(day));

export const monthDayOf = ({ dayOfMonth, nextDay }: ICommitment): number => {
  if (dayOfMonth !== null) return dayOfMonth;
  return getDate(parseISO(nextDay));
};

export const weekDayOf = ({ dayOfWeek, nextDay }: ICommitment): number => {
  if (dayOfWeek !== null) return dayOfWeek;
  return weekdayOf(nextDay);
};

// Parte do dia 1: somar meses direto no dia 31 perderia a âncora nos meses curtos.
const shiftMonths = (day: string, months: number, anchor: number) => {
  const first = FN_UTILS_DATE.addMonths(`${day.slice(0, 7)}-01`, months);
  const date = Math.min(anchor, getDaysInMonth(parseISO(first)));
  return first.slice(0, 8) + String(date).padStart(2, '0');
};

// Mesmo passo do back: a corrente parte de nextDay, não de um calendário à parte.
const followingDay = (item: ICommitment, day: string) => {
  if (item.frequency === 'daily') return FN_UTILS_DATE.addDays(day, 1);
  if (item.frequency === 'weekly') {
    const ahead = (weekDayOf(item) - weekdayOf(day) + DAYS_PER_WEEK) % DAYS_PER_WEEK;
    return FN_UTILS_DATE.addDays(day, ahead || DAYS_PER_WEEK);
  }
  if (item.frequency === 'yearly') return shiftMonths(day, MONTHS_PER_YEAR, monthDayOf(item));
  return shiftMonths(day, 1, monthDayOf(item));
};

const previousDay = (item: ICommitment, day: string) => {
  if (item.frequency === 'daily') return FN_UTILS_DATE.addDays(day, -1);
  if (item.frequency === 'weekly') return FN_UTILS_DATE.addDays(day, -DAYS_PER_WEEK);
  if (item.frequency === 'yearly') return shiftMonths(day, -MONTHS_PER_YEAR, monthDayOf(item));
  return shiftMonths(day, -1, monthDayOf(item));
};

export const occurrenceDays = (item: ICommitment, from: string, through: string): string[] => {
  let floor = item.startDay;
  if (from > floor) floor = from;

  const days: string[] = [];
  let past = previousDay(item, item.nextDay);
  while (past >= floor) {
    days.unshift(past);
    past = previousDay(item, past);
  }

  // Só de nextDay em diante as ocorrências gastam parcela, inclusive as anteriores a `from`.
  let remaining = Number.POSITIVE_INFINITY;
  if (item.remaining !== null) remaining = item.remaining;

  let day = item.nextDay;
  for (let used = 0; used < remaining && day <= through; used++) {
    days.push(day);
    day = followingDay(item, day);
  }

  return days.filter((candidate) => candidate >= floor && candidate <= through);
};

const entriesByDay = ({ items, from, through }: ICommitmentCalendarInput) => {
  const byDay = new Map<string, ICommitmentEntry[]>();
  for (const commitment of items) {
    if (!commitment.isActive) continue;
    for (const day of occurrenceDays(commitment, from, through)) {
      const entries = byDay.get(day) || [];
      entries.push({ commitment, isPaid: commitment.paidDay === day });
      byDay.set(day, entries);
    }
  }
  return byDay;
};

const sumOf = (entries: ICommitmentEntry[]) =>
  entries.reduce((total, { commitment }) => total + commitment.amount, 0);

export const buildCommitmentCalendar = (input: ICommitmentCalendarInput): ICommitmentCell[][] => {
  const { from, through, today } = input;
  const byDay = entriesByDay(input);

  const buildCell = (day: string): ICommitmentCell => {
    const entries = byDay.get(day) || [];
    return {
      day,
      inRange: day >= from && day <= through,
      isPast: day < today,
      isToday: day === today,
      entries,
      income: sumOf(entries.filter(({ commitment }) => commitment.type === 'income')),
      expense: sumOf(entries.filter(({ commitment }) => commitment.type === 'expense')),
    };
  };

  const weeks: ICommitmentCell[][] = [];
  let monday = FN_UTILS_DATE.mondayOf(from);
  while (monday <= through) {
    const week: ICommitmentCell[] = [];
    for (let offset = 0; offset < DAYS_PER_WEEK; offset++) {
      week.push(buildCell(FN_UTILS_DATE.addDays(monday, offset)));
    }
    weeks.push(week);
    monday = FN_UTILS_DATE.addDays(monday, DAYS_PER_WEEK);
  }
  return weeks;
};

export const remainingExpense = (weeks: ICommitmentCell[][]): number => {
  const ahead = weeks.flat().filter((cell) => !cell.isPast);
  const unpaid = ahead.flatMap((cell) => cell.entries).filter(({ isPaid }) => !isPaid);
  return sumOf(unpaid.filter(({ commitment }) => commitment.type === 'expense'));
};

const dayWords = (day: string, pattern: string) => format(parseISO(day), pattern, { locale: ptBR });

export const describeRange = (from: string, through: string): string =>
  `${dayWords(from, PERIOD_DAY_PATTERN)} ${CALENDAR_WORDS.to} ${dayWords(through, PERIOD_DAY_PATTERN)}`;

const describeEntry = ({ commitment, isPaid }: ICommitmentEntry) => {
  const words = `${commitment.title} ${FN_UTILS_NUMBERS.formatCurrency(commitment.amount)}`;
  if (isPaid) return `${words}, ${CALENDAR_WORDS.paid}`;
  return words;
};

export const describeCommitmentCell = ({ day, entries }: ICommitmentCell): string =>
  `${dayWords(day, CELL_DAY_NAME_PATTERN)}: ${entries.map(describeEntry).join('; ')}`;
