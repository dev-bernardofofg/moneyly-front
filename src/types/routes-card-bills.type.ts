import type { CardBillHistory } from '@/api/generated/types/CardBillHistory';
import type { CardBills } from '@/api/generated/types/CardBills';

export type HistoryBill = CardBillHistory['bills'][number];

export type HistoryInstallmentItem = CardBillHistory['installmentItems'][number];

export type OpenBillTotal = Pick<CardBills['bills'][number], 'accountId' | 'total'>;

export interface ICardOption {
  id: string;
  name: string;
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

export type TrackSlot = 'done' | 'current' | 'left';

export interface ITrackSlot {
  installment: number;
  state: TrackSlot;
}

export interface IInstallmentTracksProps {
  items: HistoryInstallmentItem[];
  owedDue: string | null;
}

export interface ITrackProps {
  track: IInstallmentTrack;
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
  isLoading?: boolean;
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
  cardName: string;
  disabled?: boolean;
  bill: HistoryBill;
  bills: HistoryBill[];
  items: HistoryInstallmentItem[];
  owedDue: string | null;
  onMark: () => void;
}

export interface IBillPartProps {
  bill: HistoryBill;
}

export interface IBillInstallmentsProps extends IBillPartProps {
  items: HistoryInstallmentItem[];
}

export interface IInstallmentRowsProps {
  rows: IBillInstallment[];
}

export interface ICardBillsTarget {
  card: string;
  // Dia do vencimento (yyyy-MM-dd); sem ele o mês segue a fatura devida.
  due?: string;
}

// Formas reduzidas que os testes de Faturas entregam no lugar das respostas da API.
export interface ICardAccountMock {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
}

export interface IOpenBillMock {
  accountId: string;
  total: number;
  dueDate: string;
}

export interface ICardHistoryMock {
  accountId: string;
  bills: unknown[];
  installmentItems: unknown[];
}

export interface ICardHistoryMockParams {
  accountId: string;
}
