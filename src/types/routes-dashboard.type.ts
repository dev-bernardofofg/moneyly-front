import type { Account } from '@/api/generated/types/Account';
import type { CardBills } from '@/api/generated/types/CardBills';
import type { DashboardOverview } from '@/api/generated/types/DashboardOverview';
import type { DashboardStats } from '@/api/generated/types/DashboardStats';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { Transaction } from '@/api/generated/types/Transaction';
import type { DeltaFlow, IDeltaPill } from '@/types/components-cards.type';
import type { ReactNode } from 'react';

export type DashboardBill = CardBills['bills'][number];

export type DashboardBillLimit = NonNullable<DashboardBill['limit']>;

export type DashboardChartSeries = DashboardOverview['chart']['data'];

export type SamePoint = NonNullable<FinancialInsights['spending']['samePoint']>;

export type DashboardSubscriptions = DashboardOverview['previews']['subscriptions'];

export type NextPayment = NonNullable<ForecastResponse['freeBalance']['nextPayment']>;

export type FreeBalanceEvent = ForecastResponse['freeBalance']['events'][number];

// Todos os dias são yyyy-MM-dd de São Paulo.
export interface ICalendarInput {
  periodStart: string;
  periodLastDay: string;
  today: string;
  salaryDay: string | null;
  isCurrent: boolean;
  coveredThrough: string | null;
  spentByDay: ReadonlyMap<string, number>;
  events: FreeBalanceEvent[];
  bills: DashboardBill[];
}

export interface ICalendarEntry {
  kind: FreeBalanceEvent['kind'];
  name: string;
  amount: number;
  accountId: string | null;
  // Vencimento original: o pendente aparece em hoje, mas a fatura se casa por este dia.
  day: string;
  isPending: boolean;
}

export interface ICalendarCell {
  day: string;
  inRange: boolean;
  isToday: boolean;
  isFuture: boolean;
  isPayday: boolean;
  isMissing: boolean;
  spent: number;
  level: 0 | 1 | 2 | 3;
  entries: ICalendarEntry[];
  bills: DashboardBill[];
  paidBills: IPaidBill[];
}

// Paga que o endpoint só devolve no `lastPaid` da fatura seguinte.
export interface IPaidBill {
  accountId: string;
  name: string;
  lastPaid: NonNullable<DashboardBill['lastPaid']>;
}

export interface ICalendar {
  weeks: ICalendarCell[][];
  billsOutside: DashboardBill[];
}

export interface ITransactionPage {
  data?: Transaction[];
}

export interface ITransactionList {
  data?: Transaction[] | ITransactionPage;
}

export interface BillItem {
  key: string;
  name: string;
  amount: number;
}

export interface BillsBySalary {
  before: DashboardBill[];
  after: DashboardBill[];
}

export interface BillRowProps {
  bill: DashboardBill;
  // Quanto o Saldo Livre conta acima da fatura mostrada.
  predicted?: number;
  // Quanto o Saldo Livre conta abaixo dela.
  credit?: number;
  isPending?: boolean;
}

export interface ICalendarActionInput {
  forecast?: ForecastResponse;
  forecastLoading: boolean;
  cardBills?: CardBills;
}

export interface IPeriodCalendarSectionProps extends ICalendarActionInput {
  forecastError: boolean;
  onRetryForecast?: () => void;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface IPeriodCalendarCellProps {
  cell: ICalendarCell;
  onOpen: (day: string, opener: HTMLButtonElement) => void;
}

export interface IDayDetailDialogProps {
  cell: ICalendarCell | null;
  expenses: Transaction[];
  bills: DashboardBill[];
  events: FreeBalanceEvent[];
  nextPayment: NextPayment | null;
  onClose: (day: string) => void;
  onCloseAutoFocus: (event: Event) => void;
}

export interface ICardEventRowProps {
  entry: ICalendarEntry;
  // Fecha o detalhe: com o diálogo modal aberto o toast não recebe clique nem foco.
  onPaid: () => void;
}

export interface IBillPaymentUndo {
  // Vai no aviso: com várias faturas, o "Desfazer" precisa dizer de qual é.
  billName: string;
  onOffered: () => void;
}

export interface IBillPaymentActionInput {
  // Só quem não tem outro "Desfazer" na tela passa isto.
  undo?: IBillPaymentUndo;
}

export interface ICalendarBillsListProps {
  data?: CardBills;
  bills: DashboardBill[];
  events: FreeBalanceEvent[];
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface IDayBill {
  bill: DashboardBill;
  isPending: boolean;
}

export interface IDayBills {
  rows: IDayBill[];
  // Evento de cartão sem linha no endpoint de faturas.
  unmatched: ICalendarEntry[];
}

export interface IFlowCardsProps {
  stats?: DashboardStats;
  samePoint: SamePoint | null;
  loading: boolean;
}

export interface IFlowCard {
  flow: DeltaFlow;
  label: string;
  amount: string;
  pill: IDeltaPill | null;
  through?: string;
}

export interface RankedCategory {
  key: string;
  name: string;
  amount: number;
}

export interface IBlockBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IBlockRect extends IBlockBox {
  key: string;
  labelled: boolean;
}

export interface ICategoryBlock extends IBlockRect {
  name: string;
  amount: string;
  label: string;
  tone: string;
}

// Total do período e o que os blocos somam a mais que ele.
export interface ISpentSummary {
  total: string;
  refund: string | null;
}

export interface CategoryRankingSectionProps {
  series: DashboardChartSeries;
  stats?: DashboardStats;
  loading: boolean;
  error?: boolean;
  onRetry?: () => void;
}

export interface SubscriptionsNoticeProps {
  subscriptions?: DashboardSubscriptions;
}

export interface AccountGroupProps {
  label: string;
  children: ReactNode;
}

export interface AccountRowProps {
  name: string;
  amount?: number | null;
  missingLabel: string;
  note?: string;
  muted?: boolean;
}

export interface SetupStep {
  key: string;
  text: string;
  href: string;
}

export interface AccountsOverviewSectionProps {
  cardBills?: CardBills;
}

export interface BillPaymentStatusProps {
  bill: DashboardBill;
  predicted?: number;
}

export type LastPaidBillProps = IPaidBill;

export interface CardBillsTestWrapperProps {
  children: ReactNode;
}

export interface PrivateErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export interface ICalendarScenario {
  rows?: Transaction[];
  bills?: DashboardBill[];
  events?: FreeBalanceEvent[];
  periods?: FinancialPeriodSummary[];
  selectedPeriodId?: string | null;
  accounts?: Account[];
  mode?: CardBills['mode'] | null;
  total?: number;
  transactionsPending?: boolean;
  transactionsError?: boolean;
  transactionsPaused?: boolean;
  periodsError?: boolean;
  periodsPaused?: boolean;
  forecastLoading?: boolean;
  forecastError?: boolean;
  billsLoading?: boolean;
  billsError?: boolean;
}
