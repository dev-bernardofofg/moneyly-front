import { FN_UTILS_DATE } from '@/lib/date';
import type {
  CardOption,
  HistoryBill,
  HistoryChartRow,
  HistoryInstallmentItem,
  InstallmentCellView,
  OpenBillTotal,
} from '@/types/routes-card-bills.type';
import { ptBR } from 'date-fns/locale';
import { COLUMN_LABEL_PATTERN, FORECAST_MARK } from './card-bills.constant';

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

export const cellOf = (
  item: HistoryInstallmentItem,
  dueDate: string
): InstallmentCellView | null => {
  const cell = item.installments.find((installment) => installment.dueDate === dueDate);
  if (!cell) return null;
  return { text: `${cell.number}/${item.count}`, projected: cell.projected };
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
