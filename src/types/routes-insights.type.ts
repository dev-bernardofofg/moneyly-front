import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { SubscriptionCandidate } from '@/api/generated/types/SubscriptionCandidate';
import type { ReactNode } from 'react';

export type InsightCategory = FinancialInsights['categories'][number];

export interface ICompositionSegment {
  key: 'free' | 'recurring' | 'cards';
  label: string;
  value: number;
  color: string;
}

export interface IAdjustmentsSectionProps {
  categories: InsightCategory[];
}

export interface IFreeBalanceBreakdownSectionProps {
  forecast?: ForecastResponse;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface IBreakdownLineProps {
  label: string;
  value: number;
  sign: '+' | '−';
  note?: string;
}

export interface ICompositionBarProps {
  forecast: ForecastResponse;
}

export interface IForecastOverrides {
  components?: Partial<ForecastResponse['freeBalance']['components']>;
  total?: number;
  confidence?: ForecastResponse['freeBalance']['confidence'];
  informedBills?: ForecastResponse['freeBalance']['informedBills'];
}

export interface IVersusAverageNote {
  text: string;
  className: string;
}

export interface ICategoryRowProps {
  name: string;
  amount: number;
  share: number;
  note?: IVersusAverageNote | null;
}

export interface ISpendingByCategorySectionProps {
  insights?: FinancialInsights;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface ISpendingHistorySectionProps {
  insights?: FinancialInsights;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface IInsightsPanelProps {
  insights: FinancialInsights;
}

export interface ISubscriptionRowProps {
  candidate: SubscriptionCandidate;
}

export interface IInsightsTestWrapperProps {
  children: ReactNode;
}
