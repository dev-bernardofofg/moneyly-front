import { BILL_DAY_PATTERN, DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import { FN_UTILS_DATE, format } from '@/lib/date';
import type {
  BillPhase,
  BillSituation,
  CardOption,
  HistoryBill,
  HistoryChartRow,
  HistoryInstallmentItem,
  IBillInstallment,
  IBillSituation,
  IBreakdownItem,
  IInstallmentTrack,
  IInstallmentTracks,
  InstallmentCellView,
  OpenBillTotal,
} from '@/types/routes-card-bills.type';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  MAX_BILL_CATEGORIES,
  OTHER_LABEL,
  UNDETAILED_LABEL,
} from '../dashboard/card-bills.constant';
import {
  CELL_SEPARATOR,
  COLUMN_LABEL_PATTERN,
  FORECAST_MARK,
  JANUARY,
  MIN_DELTA_PCT,
  MONTH_LABEL_PATTERN,
  OTHER_TONE,
  SITUATION_LABEL,
  UNDETAILED_TONE,
} from './card-bills.constant';

export const columnLabel = ({ dueDate, status }: Pick<HistoryBill, 'dueDate' | 'status'>) => {
  const label = FN_UTILS_DATE.formatInBusinessTZ(dueDate, COLUMN_LABEL_PATTERN, ptBR);
  if (status === 'closed') return label;
  return `${label}${FORECAST_MARK}`;
};

export const toChartRows = (bills: HistoryBill[]): HistoryChartRow[] =>
  bills.map((bill) => {
    const row: HistoryChartRow = {
      name: columnLabel(bill),
      installments: 0,
      other: 0,
      forecastInstallments: 0,
      forecastOther: 0,
    };
    if (bill.status === 'closed') {
      row.installments = bill.installments;
      row.other = bill.other;
      return row;
    }
    row.forecastInstallments = bill.installments;
    row.forecastOther = bill.other;
    return row;
  });

// Antecipação lança várias parcelas da mesma compra numa fatura só: a célula lista todas.
export const cellOf = (
  item: HistoryInstallmentItem,
  dueDate: string
): InstallmentCellView | null => {
  const cells = item.installments.filter((installment) => installment.dueDate === dueDate);
  if (cells.length === 0) return null;
  return {
    text: cells.map((cell) => `${cell.number}/${item.count}`).join(CELL_SEPARATOR),
    projected: cells.every((cell) => cell.projected),
  };
};

export const legacySituation = ({
  status,
  payment,
}: Pick<HistoryBill, 'status' | 'payment'>): BillSituation => {
  if (payment) return 'paid';
  if (status === 'closed') return 'pending';
  if (status === 'open') return 'current';
  return 'projected';
};

// Começa no cartão de maior fatura aberta; sem as faturas, no primeiro cartão.
export const defaultCardId = (
  cards: CardOption[],
  bills: OpenBillTotal[] | undefined
): string | undefined => {
  let largest: OpenBillTotal | undefined;
  if (bills) {
    for (const bill of bills) {
      const isListed = cards.some((card) => card.id === bill.accountId);
      if (isListed && (!largest || bill.total > largest.total)) largest = bill;
    }
  }
  if (largest) return largest.accountId;
  return cards[0]?.id;
};

// Dia puro não passa por fuso: lido como instante UTC, voltaria um dia em São Paulo.
const toDay = (value: string): string => {
  if (value.length === BILL_DAY_PATTERN.length) return value;
  return FN_UTILS_DATE.businessDay(value);
};

export const describeClosing = (closingDate: string | null, today: string): string | null => {
  if (!closingDate) return null;
  const days = differenceInCalendarDays(parseISO(toDay(closingDate)), parseISO(toDay(today)));
  // No dia do fechamento a compra já vai para a fatura seguinte.
  if (days <= 0) return 'fechada';
  if (days === 1) return 'fecha amanhã';
  return `fecha em ${days} dias`;
};

export const billPhase = (bill: HistoryBill, owedDue: string | null): BillPhase => {
  if (owedDue) {
    const due = toDay(bill.dueDate);
    const owed = toDay(owedDue);
    if (due < owed) return 'past';
    if (due > owed) return 'forecast';
    return 'owed';
  }
  if (bill.status === 'closed') return 'past';
  if (bill.status === 'open') return 'owed';
  return 'forecast';
};

export const billSituation = (bill: HistoryBill, owedDue: string | null): IBillSituation => {
  if (bill.payment) {
    const paidAt = FN_UTILS_DATE.formatInBusinessTZ(bill.payment.paidAt, DUE_DATE_PATTERN);
    return { label: `paga em ${paidAt}`, tone: 'good' };
  }
  if (owedDue && billPhase(bill, owedDue) === 'owed') return { label: 'a pagar', tone: 'neutral' };
  return { label: SITUATION_LABEL[legacySituation(bill)], tone: 'neutral' };
};

export const monthLabel = (dueDate: string, isFirst: boolean): string => {
  const day = toDay(dueDate);
  const [, month] = day.split('-');
  let pattern = MONTH_LABEL_PATTERN;
  if (isFirst || month === JANUARY) pattern = COLUMN_LABEL_PATTERN;
  return format(parseISO(day), pattern, { locale: ptBR });
};

export const closedDeltaPct = (bills: HistoryBill[], dueDate: string): number | null => {
  const index = bills.findIndex((bill) => toDay(bill.dueDate) === toDay(dueDate));
  const current = bills[index];
  const previous = bills[index - 1];
  if (!current || !previous) return null;
  if (current.status !== 'closed' || previous.status !== 'closed') return null;
  // Total zero ou negativo não dá percentual que faça sentido.
  if (current.total <= 0 || previous.total <= 0) return null;

  const delta = ((current.total - previous.total) / previous.total) * 100;
  if (Math.abs(delta) < MIN_DELTA_PCT) return null;
  return delta;
};

const sumOf = (items: Pick<IBreakdownItem, 'amount'>[]): number =>
  items.reduce((total, { amount }) => total + amount, 0);

export const billBreakdown = (bill: HistoryBill): IBreakdownItem[] => {
  const ranked = [...bill.categories].sort((a, b) => b.amount - a.amount);
  const positive = ranked.filter((category) => category.amount > 0);
  const items: IBreakdownItem[] = positive.slice(0, MAX_BILL_CATEGORIES).map((category, tone) => ({
    key: category.categoryId,
    name: category.name,
    amount: category.amount,
    tone,
  }));

  const other = sumOf(positive.slice(MAX_BILL_CATEGORIES));
  if (other > 0) items.push({ key: 'other', name: OTHER_LABEL, amount: other, tone: OTHER_TONE });

  for (const category of ranked) {
    if (category.amount >= 0) continue;
    items.push({
      key: category.categoryId,
      name: category.name,
      amount: category.amount,
      tone: null,
    });
  }

  const undetailed = bill.total - sumOf(ranked);
  if (undetailed !== 0) {
    let tone: number | null = null;
    if (undetailed > 0) tone = UNDETAILED_TONE;
    items.push({ key: 'undetailed', name: UNDETAILED_LABEL, amount: undetailed, tone });
  }
  return items;
};

export const hasPostedPurchases = (bill: HistoryBill): boolean =>
  sumOf(bill.categories) !== bill.projected;

const numbersOn = (item: HistoryInstallmentItem, day: string): number[] =>
  item.installments
    .filter((installment) => toDay(installment.dueDate) === day)
    .map((installment) => installment.number)
    .sort((a, b) => a - b);

// Compras homônimas existem: o título sozinho não serve de chave.
const itemKey = (item: HistoryInstallmentItem, index: number): string => `${index}:${item.title}`;

export const installmentsOf = (
  items: HistoryInstallmentItem[],
  dueDate: string
): IBillInstallment[] => {
  const day = toDay(dueDate);
  return items.flatMap((item, index): IBillInstallment[] => {
    const numbers = numbersOn(item, day);
    if (numbers.length === 0) return [];
    return [
      {
        key: itemKey(item, index),
        title: item.title,
        position: numbers.map((number) => `${number}/${item.count}`).join(CELL_SEPARATOR),
        amount: item.amount * numbers.length,
      },
    ];
  });
};

// Quantas parcelas ficaram para trás da fatura devida, inclusive as anteriores ao histórico.
const doneBefore = (item: HistoryInstallmentItem, owedDay: string | null): number => {
  if (!owedDay) {
    const posted = item.installments.filter((installment) => !installment.projected);
    return Math.max(0, ...posted.map((installment) => installment.number));
  }
  const [current] = numbersOn(item, owedDay);
  if (current) return current - 1;

  const ahead = item.installments.filter((installment) => toDay(installment.dueDate) > owedDay);
  if (ahead.length > 0) return Math.min(...ahead.map((installment) => installment.number)) - 1;
  return Math.max(0, ...item.installments.map((installment) => installment.number));
};

// O histórico para em 12 meses: o fim sai da última parcela conhecida.
const endOf = (item: HistoryInstallmentItem): string => {
  const last = item.installments.reduce((best, installment) => {
    if (installment.number > best.number) return installment;
    return best;
  });
  return FN_UTILS_DATE.addMonths(toDay(last.dueDate), item.count - last.number);
};

export const installmentTracks = (
  items: HistoryInstallmentItem[],
  owedDue: string | null
): IInstallmentTracks => {
  let owedDay: string | null = null;
  if (owedDue) owedDay = toDay(owedDue);

  const tracks = items.map((item, index): IInstallmentTrack => {
    let current: number | null = null;
    if (owedDay) {
      const [first] = numbersOn(item, owedDay);
      if (first) current = first;
    }
    return {
      key: itemKey(item, index),
      title: item.title,
      amount: item.amount,
      count: item.count,
      done: doneBefore(item, owedDay),
      current,
      endsAt: endOf(item),
      remaining: item.remaining,
    };
  });

  const ongoing = tracks.filter((track) => track.remaining > 0);
  return {
    ongoing,
    finished: tracks.filter((track) => track.remaining <= 0),
    remaining: ongoing.reduce((total, track) => total + track.remaining, 0),
  };
};
