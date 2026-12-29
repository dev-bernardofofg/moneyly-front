import { DAY_WORDS_PATTERN, DAYS_PER_WEEK, FLOW_WORDS } from '@/constants/calendar.constant';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  ICommitment,
  ICommitmentCalendarInput,
  ICommitmentCell,
  ICommitmentEntry,
} from '@/types/routes-recurring-transactions.type';
import { getDate, getDay, getDaysInMonth, parseISO } from 'date-fns';
import {
  CALENDAR_WORDS,
  CELL_ROUND_FROM_CENTS,
  CELL_ROUND_STEP_CENTS,
  CELL_SHORT_FROM_CENTS,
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

export const nextIncomeDay = (items: ICommitment[], today: string): string | null => {
  const yearAhead = FN_UTILS_DATE.addMonths(today, MONTHS_PER_YEAR);
  const incomes = items.filter(({ type, isActive }) => isActive && type === 'income');
  const pendingDays = (item: ICommitment) =>
    occurrenceDays(item, today, yearAhead).filter((day) => day !== item.paidDay);
  const [first] = incomes.flatMap(pendingDays).sort();
  if (!first) return null;
  return first;
};

// A célula tem cerca de 40 px: o valor exato fica na tabela e no nome do botão.
export const cellAmount = (cents: number): string => {
  if (cents >= CELL_ROUND_FROM_CENTS) {
    const rounded = Math.round(cents / CELL_ROUND_STEP_CENTS) * CELL_ROUND_STEP_CENTS;
    return FN_UTILS_NUMBERS.shortAmount(rounded);
  }
  if (cents >= CELL_SHORT_FROM_CENTS) return FN_UTILS_NUMBERS.shortAmount(cents);
  return FN_UTILS_NUMBERS.formatWholeAmount(cents);
};

export const describeRange = (from: string, through: string): string =>
  `${FN_UTILS_DATE.formatDayWords(from, PERIOD_DAY_PATTERN)} ${CALENDAR_WORDS.to} ${FN_UTILS_DATE.formatDayWords(through, PERIOD_DAY_PATTERN)}`;

// O nome do botão substitui o conteúdo da célula: o sinal e a cor do valor precisam virar palavra.
const describeEntry = ({ commitment, isPaid }: ICommitmentEntry) => {
  const words = [`${commitment.title} ${FN_UTILS_NUMBERS.formatCurrency(commitment.amount)}`];
  if (commitment.type === 'income') words.unshift(FLOW_WORDS.income);
  const named = words.join(' ');
  if (isPaid) return `${named}, ${CALENDAR_WORDS.paid}`;
  return named;
};

// Com um item só, o valor dele já é o total.
const describeTotals = ({ entries, income, expense }: ICommitmentCell) => {
  const totals: string[] = [];
  if (entries.length < 2) return totals;
  const money = FN_UTILS_NUMBERS.formatCurrency;
  if (income > 0) totals.push(`${FLOW_WORDS.income} ${money(income)}`);
  if (expense > 0) totals.push(`${FLOW_WORDS.outgoing} ${money(expense)}`);
  return totals;
};

export const describeCommitmentCell = (cell: ICommitmentCell): string => {
  const words = [...cell.entries.map(describeEntry), ...describeTotals(cell)];
  return `${FN_UTILS_DATE.formatDayWords(cell.day, DAY_WORDS_PATTERN)}: ${words.join('; ')}`;
};
