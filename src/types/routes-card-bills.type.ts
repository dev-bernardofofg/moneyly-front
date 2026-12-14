import type { CardBillHistory } from '@/api/generated/types/CardBillHistory';

export type HistoryBill = CardBillHistory['bills'][number];

export type HistoryInstallmentItem = CardBillHistory['installmentItems'][number];

export interface HistoryChartRow {
  name: string;
  installments: number;
  other: number;
  forecastInstallments: number;
  forecastOther: number;
}

export interface InstallmentCellView {
  text: string;
  projected: boolean;
}

export interface BillHistoryChartProps {
  bills: HistoryBill[];
  loading?: boolean;
}

export interface InstallmentItemsTableProps {
  bills: HistoryBill[];
  items: HistoryInstallmentItem[];
}

export interface CardOption {
  id: string;
  name: string;
}

export interface CardSelectProps {
  cards: CardOption[];
  value: string;
  onChange: (cardId: string) => void;
}
