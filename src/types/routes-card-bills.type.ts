import type { CardBillHistory } from '@/api/generated/types/CardBillHistory';
import type { CardBills } from '@/api/generated/types/CardBills';

export type HistoryBill = CardBillHistory['bills'][number];

export type HistoryInstallmentItem = CardBillHistory['installmentItems'][number];

// `type`, não `interface`: o gráfico pede Record<string, unknown>, que interface não satisfaz.
export type HistoryChartRow = {
  name: string;
  installments: number;
  other: number;
  forecastInstallments: number;
  forecastOther: number;
};

export type BillSituation = 'paid' | 'pending' | 'current' | 'projected';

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

export type OpenBillTotal = Pick<CardBills['bills'][number], 'accountId' | 'total'>;

export interface CardOption {
  id: string;
  name: string;
}

export interface CardSelectProps {
  cards: CardOption[];
  value: string;
  onChange: (cardId: string) => void;
}
