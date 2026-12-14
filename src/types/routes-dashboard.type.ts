import type { CardBills } from '@/api/generated/types/CardBills';
import type { DashboardOverview } from '@/api/generated/types/DashboardOverview';
import type { DashboardStats } from '@/api/generated/types/DashboardStats';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export type DashboardBill = CardBills['bills'][number];

export type DashboardBillLimit = NonNullable<DashboardBill['limit']>;

export type DashboardChartSeries = DashboardOverview['chart']['data'];

export type StatVariant = 'default' | 'secondary' | 'destructive';

export interface StatConfig {
  name: string;
  indicator: keyof DashboardStats;
  icon: LucideIcon;
  description: string;
  isMonetary?: boolean;
  variant: StatVariant;
}

export interface BillSegment {
  key: string;
  name: string;
  amount: number;
  color: string;
}

export interface SetupStep {
  key: string;
  text: string;
  href: string;
}

export interface DashboardAlert {
  key: string;
  Icon: LucideIcon;
  iconClassName: string;
  text: string;
  description?: string;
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
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface CardLimitProps {
  limit: DashboardBillLimit;
}

export interface CardBillsTestWrapperProps {
  children: ReactNode;
}

export interface PrivateErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}
