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

export type BillPhase = 'past' | 'owed' | 'forecast';

export interface IBillSituation {
  label: string;
  tone: 'good' | 'neutral';
}

export interface IBreakdownItem {
  key: string;
  name: string;
  amount: number;
  // Índice em BREAKDOWN_TONES; null fica fora da barra.
  tone: number | null;
}

export interface IBillInstallment {
  key: string;
  title: string;
  position: string;
  amount: number;
}

export interface IInstallmentTrack {
  key: string;
  title: string;
  amount: number;
  count: number;
  done: number;
  current: number | null;
  endsAt: string;
  remaining: number;
}

export interface IInstallmentTracks {
  ongoing: IInstallmentTrack[];
  finished: IInstallmentTrack[];
  remaining: number;
}

export interface ICardTile {
  id: string;
  name: string;
  // Sem a fatura (falha ou ainda carregando) o cartão continua clicável.
  bill: Pick<CardBills['bills'][number], 'total' | 'dueDate' | 'closingDate' | 'limit'> | null;
}

export interface ICardTilesProps {
  cards: ICardTile[];
  value: string;
  total: number | null;
  onChange: (cardId: string) => void;
}

export interface IMonthColumnsProps {
  bills: HistoryBill[];
  owedDue: string | null;
  value: string;
  onChange: (dueDate: string) => void;
}

export interface IBillDetailProps {
  accountId: string;
  bill: HistoryBill;
  bills: HistoryBill[];
  items: HistoryInstallmentItem[];
  owedDue: string | null;
  onMarked: () => void;
}

export interface IBillPartProps {
  bill: HistoryBill;
}

export interface IBillInstallmentsProps extends IBillPartProps {
  items: HistoryInstallmentItem[];
}

export interface IPickedBill {
  accountId: string;
  // null: só o cartão foi escolhido, o mês segue a fatura devida.
  dueDate: string | null;
}
