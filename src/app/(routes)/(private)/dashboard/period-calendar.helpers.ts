import type { Account } from '@/api/generated/types/Account';
import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import type { Transaction } from '@/api/generated/types/Transaction';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  DashboardBill,
  FreeBalanceEvent,
  ICalendar,
  ICalendarCell,
  ICalendarEntry,
  ICalendarInput,
  IDayBill,
  IDayBills,
  IPaidBill,
  ITransactionList,
} from '@/types/routes-dashboard.type';
import { format, getISODay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { billKey, splitBillsBySalary } from './card-bills.helpers';
import { DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import {
  CALENDAR_MAX_WEEKS,
  CALENDAR_TITLE,
  CELL_WORDS,
  DAY_WORDS_PATTERN,
  DAYS_PER_WEEK,
  SPENT_LEVELS,
} from './period-calendar.constant';

const sumAmounts = (entries: ICalendarEntry[]) =>
  entries.reduce((total, entry) => total + entry.amount, 0);

export const sumByFlow = (entries: ICalendarEntry[]) => ({
  income: sumAmounts(entries.filter(({ kind }) => kind === 'income')),
  outgoing: sumAmounts(entries.filter(({ kind }) => kind !== 'income')),
});

const mondayOf = (day: string) => FN_UTILS_DATE.addDays(day, 1 - getISODay(parseISO(day)));

const addToDay = <T>(byDay: Map<string, T[]>, day: string, item: T) => {
  const items = byDay.get(day) || [];
  items.push(item);
  byDay.set(day, items);
};

// Pendente ainda está contado no Saldo Livre: vai para a célula de hoje.
const entriesByCell = ({ events, today, isCurrent }: ICalendarInput) => {
  const byDay = new Map<string, ICalendarEntry[]>();
  if (!isCurrent) return byDay;

  for (const { date, kind, name, amount, accountId } of events) {
    const day = FN_UTILS_DATE.businessDay(date);
    const isPending = day < today;
    let cellDay = day;
    if (isPending) cellDay = today;
    addToDay(byDay, cellDay, { kind, name, amount, accountId, day, isPending });
  }
  return byDay;
};

// No período atual a paga sai da lista do endpoint e só aparece no `lastPaid` da seguinte.
const billsByCell = (bills: DashboardBill[], payday: string | null) => {
  const due = new Map<string, DashboardBill[]>();
  const paid = new Map<string, IPaidBill[]>();
  const returnedAsPaid = new Set<string>();

  for (const bill of bills) {
    if (!bill.dueDate) continue;
    const day = FN_UTILS_DATE.businessDay(bill.dueDate);
    if (bill.payment) returnedAsPaid.add(`${bill.accountId}:${day}`);
    // Do salário em diante fica na lista, como no Saldo Livre.
    if (!payday || day < payday) addToDay(due, day, bill);
  }

  for (const { accountId, name, lastPaid } of bills) {
    if (!lastPaid) continue;
    const day = FN_UTILS_DATE.businessDay(lastPaid.dueDate);
    if (returnedAsPaid.has(`${accountId}:${day}`)) continue;
    addToDay(paid, day, { accountId, name, lastPaid });
  }
  return { due, paid };
};

// No período atual, hoje e todo item contado precisam de célula. No dia do fechamento o
// período aberto só começa amanhã.
const calendarRange = (input: ICalendarInput, entryDays: string[]) => {
  const starts = [input.periodStart];
  const ends = [input.periodLastDay];
  if (input.isCurrent) {
    starts.push(input.today);
    ends.push(input.today, ...entryDays);
    if (input.salaryDay) ends.push(input.salaryDay);
  }
  return { start: starts.sort()[0]!, end: ends.sort().at(-1)! };
};

const gridWeeks = (start: string, end: string, today: string | null) => {
  const mondays: string[] = [];
  let monday = mondayOf(start);
  while (monday <= end) {
    mondays.push(monday);
    monday = FN_UTILS_DATE.addDays(monday, DAYS_PER_WEEK);
  }

  let from = Math.max(mondays.length - CALENDAR_MAX_WEEKS, 0);
  // O corte não passa da semana de hoje, que carrega os pendentes: salário distante estica a grade.
  if (today) from = Math.min(from, mondays.indexOf(mondayOf(today)));

  return mondays
    .slice(from)
    .map((first) =>
      Array.from({ length: DAYS_PER_WEEK }, (_, offset) => FN_UTILS_DATE.addDays(first, offset))
    );
};

// Terços dos dias com gasto: dias de mesmo valor ficam no mesmo nível.
const spentLevel = (spent: number, ranked: number[]): ICalendarCell['level'] => {
  if (spent === 0) return 0;
  const upToHere = ranked.filter((amount) => amount <= spent).length;
  return Math.ceil((upToHere * SPENT_LEVELS) / ranked.length) as ICalendarCell['level'];
};

export const buildCalendar = (input: ICalendarInput): ICalendar => {
  const { today, isCurrent, coveredThrough } = input;
  const entries = entriesByCell(input);
  const { start, end } = calendarRange(input, [...entries.keys()]);
  const isInRange = (day: string) => day >= start && day <= end;
  const ranked = [...input.spentByDay]
    .filter(([day]) => isInRange(day))
    .map(([, amount]) => amount);

  let currentDay: string | null = null;
  let payday: string | null = null;
  if (isCurrent) {
    currentDay = today;
    payday = input.salaryDay;
  }

  // Só ordena: o corte no salário do splitBillsBySalary espera ISO e aqui o dia é yyyy-MM-dd.
  const bills = splitBillsBySalary(input.bills, null).before;
  const billCells = billsByCell(bills, payday);

  const buildCell = (day: string): ICalendarCell => {
    const inRange = isInRange(day);
    let spent = 0;
    if (inRange) spent = input.spentByDay.get(day) || 0;
    const isUncovered = coveredThrough !== null && day > coveredThrough && day < today;

    return {
      day,
      inRange,
      isToday: day === currentDay,
      isFuture: day > today,
      isPayday: day === payday,
      isMissing: inRange && isUncovered && spent === 0,
      spent,
      level: spentLevel(spent, ranked),
      entries: entries.get(day) || [],
      bills: billCells.due.get(day) || [],
      paidBills: billCells.paid.get(day) || [],
    };
  };

  const weeks = gridWeeks(start, end, currentDay).map((days) => days.map(buildCell));
  const placed = new Set(weeks.flat().flatMap((cell) => cell.bills));
  return { weeks, billsOutside: bills.filter((bill) => !placed.has(bill)) };
};

// Sem page e limit, a API aninha a lista em data.data; o tipo gerado diz data.
const listRows = (response: unknown): Transaction[] => {
  const payload = (response as ITransactionList | undefined)?.data;
  if (Array.isArray(payload)) return payload;
  return payload?.data || [];
};

export const spentByDay = (response: unknown): Map<string, number> => {
  const totals = new Map<string, number>();
  for (const { type, amount, date } of listRows(response)) {
    if (type !== 'expense') continue;
    const day = FN_UTILS_DATE.businessDay(date);
    totals.set(day, (totals.get(day) || 0) + amount);
  }
  return totals;
};

const describeBill = (name: string, isPaid: boolean) => {
  if (isPaid) return `${CELL_WORDS.bill} ${name} ${CELL_WORDS.paid}`;
  return `${CELL_WORDS.bill} ${name}`;
};

export const formatDayWords = (day: string, pattern: string): string =>
  format(parseISO(day), pattern, { locale: ptBR });

// O valor de cartão já vem em `entries`: a fatura só entra pelo nome, para não somar duas vezes.
export const describeCell = (cell: ICalendarCell): string => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const words = [formatDayWords(cell.day, DAY_WORDS_PATTERN)];
  if (cell.isToday) words.push(CELL_WORDS.today);
  if (cell.isPayday) words.push(CELL_WORDS.payday);
  if (cell.spent > 0) words.push(`${money(cell.spent)} ${CELL_WORDS.spent}`);
  if (cell.isMissing) words.push(CELL_WORDS.missing);

  const { income, outgoing } = sumByFlow(cell.entries);
  if (income > 0) words.push(`${CELL_WORDS.income} ${money(income)}`);
  if (outgoing > 0) words.push(`${CELL_WORDS.outgoing} ${money(outgoing)}`);
  if (cell.entries.some(({ isPending }) => isPending)) words.push(CELL_WORDS.pending);

  words.push(...cell.bills.map(({ name, payment }) => describeBill(name, Boolean(payment))));
  words.push(...cell.paidBills.map(({ name }) => describeBill(name, true)));
  return words.join(', ');
};

export const expensesOfDay = (response: unknown, day: string): Transaction[] =>
  listRows(response).filter(
    ({ type, date }) => type === 'expense' && FN_UTILS_DATE.businessDay(date) === day
  );

export const shownPeriod = (periods: FinancialPeriodSummary[], selectedPeriodId: string | null) => {
  const selected = periods.find(({ id }) => id === selectedPeriodId);
  if (selected) return selected;
  return periods.find(({ isCurrent }) => isCurrent);
};

export const describePeriod = (period: FinancialPeriodSummary | undefined): string => {
  if (!period) return CALENDAR_TITLE;
  const first = FN_UTILS_DATE.formatInBusinessTZ(period.startDate, DUE_DATE_PATTERN);
  const last = FN_UTILS_DATE.formatLastDay(period.endDate, DUE_DATE_PATTERN);
  return `${CALENDAR_TITLE} · ${first} a ${last}`;
};

// Até onde há extrato importado em alguma conta corrente.
export const latestCoveredDay = (accounts: Account[]): string | null => {
  const days: string[] = [];
  for (const { type, dataThrough } of accounts) {
    if (type === 'checking' && dataThrough) days.push(FN_UTILS_DATE.businessDay(dataThrough));
  }
  const latest = days.sort().at(-1);
  if (latest) return latest;
  return null;
};

export const gridBounds = ({ weeks }: ICalendar) => ({
  startDate: weeks[0]![0]!.day,
  endDate: weeks.at(-1)!.at(-1)!.day,
});

export const hasCellContent = ({ entries, bills, paidBills }: ICalendarCell): boolean =>
  entries.length + bills.length + paidBills.length > 0;

const isBillDueOn = (bill: DashboardBill, accountId: string | null, day: string) => {
  if (!bill.dueDate || bill.accountId !== accountId) return false;
  return FN_UTILS_DATE.businessDay(bill.dueDate) === day;
};

// O pendente está na célula de hoje e a fatura no dia original: casa por `entry.day`.
export const dayBills = (cell: ICalendarCell, bills: DashboardBill[]): IDayBills => {
  const rows = new Map<string, IDayBill>();
  for (const bill of cell.bills) rows.set(billKey(bill), { bill, isPending: false });

  const unmatched: ICalendarEntry[] = [];
  for (const entry of cell.entries) {
    if (entry.kind !== 'card_bill') continue;
    const bill = bills.find((candidate) => isBillDueOn(candidate, entry.accountId, entry.day));
    if (bill) rows.set(billKey(bill), { bill, isPending: entry.isPending });
    else unmatched.push(entry);
  }
  return { rows: [...rows.values()], unmatched };
};

const countedEvent = (bill: DashboardBill, events: FreeBalanceEvent[]) =>
  events.find(
    ({ kind, accountId, date }) =>
      kind === 'card_bill' && isBillDueOn(bill, accountId, FN_UTILS_DATE.businessDay(date))
  );

export const predictedCharges = (bill: DashboardBill, events: FreeBalanceEvent[]): number => {
  const counted = countedEvent(bill, events);
  if (!counted || counted.amount <= bill.total) return 0;
  return counted.amount - bill.total;
};

// O Saldo Livre abate o crédito da fatura anterior; o endpoint de faturas, não. Sem evento não dá
// para saber: paga, fora da janela e crédito cobrindo tudo ficam iguais.
export const previousCredit = (bill: DashboardBill, events: FreeBalanceEvent[]): number => {
  const counted = countedEvent(bill, events);
  if (!counted || counted.amount >= bill.total) return 0;
  return bill.total - counted.amount;
};
