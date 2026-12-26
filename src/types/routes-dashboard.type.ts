import type { CardBills } from '@/api/generated/types/CardBills';
import type { DashboardOverview } from '@/api/generated/types/DashboardOverview';
import type { DashboardStats } from '@/api/generated/types/DashboardStats';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { DeltaFlow, IDeltaPill } from '@/types/components-cards.type';
import type { ReactNode } from 'react';

export type DashboardBill = CardBills['bills'][number];

export type DashboardBillLimit = NonNullable<DashboardBill['limit']>;

export type DashboardChartSeries = DashboardOverview['chart']['data'];

export type SamePoint = NonNullable<FinancialInsights['spending']['samePoint']>;

export type DashboardSubscriptions = DashboardOverview['previews']['subscriptions'];

export type NextPayment = NonNullable<ForecastResponse['freeBalance']['nextPayment']>;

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
}

export interface SalaryMarkerProps {
  nextPayment: NextPayment;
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
  widthPct: number;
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

export interface CategoryRankingSectionProps {
  series: DashboardChartSeries;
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
}

export interface LastPaidBillProps {
  accountId: string;
  name: string;
  lastPaid: NonNullable<DashboardBill['lastPaid']>;
}

export interface CardBillsSectionProps {
  data?: CardBills;
  nextPayment?: NextPayment | null;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface CardBillsTestWrapperProps {
  children: ReactNode;
}

export interface PrivateErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}
