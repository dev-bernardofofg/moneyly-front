import { BILL_DAY_PATTERN, DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import {
  MAX_BILL_CATEGORIES,
  OTHER_LABEL,
  UNDETAILED_LABEL,
} from '@/constants/card-bills.constant';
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
  ICardTile,
  IInstallmentTrack,
  IInstallmentTracks,
  InstallmentCellView,
  OpenBillTotal,
} from '@/types/routes-card-bills.type';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CELL_SEPARATOR,
  CLOSING_LABEL,
  COLUMN_LABEL_PATTERN,
  FORECAST_MARK,
  JANUARY,
  MIN_DELTA_PCT,
  MONTH_LABEL_PATTERN,
  OTHER_TONE,
  OWED_LABEL,
  SHORT_AMOUNT_FORMATTER,
  SITUATION_LABEL,
  THOUSAND,
  THOUSAND_SUFFIX,
  UNDETAILED_KEY,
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
export const toDay = (value: string): string => {
  if (value.length === BILL_DAY_PATTERN.length) return value;
  return FN_UTILS_DATE.businessDay(value);
};

export const describeClosing = (closingDate: string | null, today: string): string | null => {
  if (!closingDate) return null;
  const days = differenceInCalendarDays(parseISO(toDay(closingDate)), parseISO(toDay(today)));
  // No dia do fechamento a compra já vai para a fatura seguinte.
  if (days <= 0) return CLOSING_LABEL.closed;
  if (days === 1) return CLOSING_LABEL.tomorrow;
  return CLOSING_LABEL.inDays(days);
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
    return { label: `${SITUATION_LABEL.paid} em ${paidAt}`, tone: 'good' };
  }
  if (owedDue && billPhase(bill, owedDue) === 'owed') return { label: OWED_LABEL, tone: 'neutral' };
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
    items.push({ key: UNDETAILED_KEY, name: UNDETAILED_LABEL, amount: undetailed, tone });
  }
  return items;
};

// Parcela prevista nunca é negativa: categoria negativa é estorno lançado, mesmo com a soma zerada.
export const hasPostedPurchases = (bill: HistoryBill): boolean => {
  if (bill.categories.some((category) => category.amount < 0)) return true;
  return sumOf(bill.categories) !== bill.projected;
};

const cellsOn = (item: HistoryInstallmentItem, day: string) =>
  item.installments.filter((installment) => toDay(installment.dueDate) === day);

const numbersOn = (item: HistoryInstallmentItem, day: string): number[] =>
  cellsOn(item, day)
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
        amount: sumOf(cellsOn(item, day)),
      },
    ];
  });
};

// Antecipada é quitada antes da vez: não dá para contar pelo maior número.
const doneBefore = (item: HistoryInstallmentItem, owedDay: string | null): number => {
  let current: number | undefined;
  if (owedDay) [current] = numbersOn(item, owedDay);
  const settled = item.installments.filter((installment) => {
    if (!owedDay) return !installment.projected;
    return toDay(installment.dueDate) < owedDay;
  });
  if (current) {
    const above = settled.filter((installment) => installment.number > current);
    return current - 1 + above.length;
  }
  // Abaixo do menor número conhecido, a parcela ficou antes da janela do histórico.
  const first = Math.min(...item.installments.map((installment) => installment.number));
  return first - 1 + settled.length;
};

// O histórico para em 12 meses: o fim parte do último vencimento conhecido e soma um mês para
// cada número acima do dele que ainda não apareceu (antecipada não volta a cair).
const endOf = (item: HistoryInstallmentItem): string => {
  const lastDay = item.installments
    .map((installment) => toDay(installment.dueDate))
    .reduce((latest, day) => {
      if (day > latest) return day;
      return latest;
    });
  const highest = Math.max(...numbersOn(item, lastDay));
  const known = new Set(item.installments.map((installment) => installment.number));
  let months = 0;
  for (let number = highest + 1; number <= item.count; number += 1) {
    if (!known.has(number)) months += 1;
  }
  return FN_UTILS_DATE.addMonths(lastDay, months);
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

export const selectBillOf = (
  bills: HistoryBill[],
  pickedDue: string | null,
  owedDue: string | null
): HistoryBill | null => {
  const picked = bills.find((bill) => bill.dueDate === pickedDue);
  if (picked) return picked;
  const owed = bills.find((bill) => billPhase(bill, owedDue) === 'owed');
  if (owed) return owed;
  const last = bills[bills.length - 1];
  if (last) return last;
  return null;
};

export const limitUsedPct = (limit: NonNullable<ICardTile['bill']>['limit']): number | null => {
  if (!limit || limit.total <= 0) return null;
  return Math.round((limit.used / limit.total) * 100);
};

export const shortAmount = (cents: number): string => {
  let sign = '';
  if (cents < 0) sign = '\u2212';
  const whole = Math.round(Math.abs(cents) / 100);
  if (whole < THOUSAND) return `${sign}${whole}`;
  const thousands = SHORT_AMOUNT_FORMATTER.format(whole / THOUSAND);
  return `${sign}${thousands} ${THOUSAND_SUFFIX}`;
};

// O back só usa o valor informado quando ele passa do que já se conhece.
export const isInformedTotal = ({
  informed,
  total,
  categories,
}: Pick<HistoryBill, 'informed' | 'total' | 'categories'>): boolean =>
  informed === total && sumOf(categories) < total;

// Fatura depois da devida ainda não se paga; paga sempre pode desfazer.
// Sem saber qual é a devida, a aberta pode ser a que ainda recebe compras: só a fechada se paga.
export const canSettleBill = (bill: HistoryBill, owedDue: string | null): boolean => {
  if (bill.payment) return true;
  if (!owedDue) return bill.status === 'closed';
  return billPhase(bill, owedDue) !== 'forecast';
};
