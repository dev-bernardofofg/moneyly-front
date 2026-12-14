import { FN_UTILS_DATE } from '@/lib/date';
import type {
  BillSituation,
  CardOption,
  HistoryBill,
  HistoryChartRow,
  HistoryInstallmentItem,
  InstallmentCellView,
  OpenBillTotal,
} from '@/types/routes-card-bills.type';
import { ptBR } from 'date-fns/locale';
import { CELL_SEPARATOR, COLUMN_LABEL_PATTERN, FORECAST_MARK } from './card-bills.constant';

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

export const billSituation = ({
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
