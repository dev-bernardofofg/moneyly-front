import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { SubscriptionCandidate } from '@/api/generated/types/SubscriptionCandidate';
import type { ReactNode } from 'react';

export type InsightCategory = FinancialInsights['categories'][number];

export interface CompositionSegment {
  key: 'free' | 'recurring' | 'cards';
  label: string;
  value: number;
  color: string;
}

export interface AdjustmentsSectionProps {
  categories: InsightCategory[];
}

export interface FreeBalanceBreakdownSectionProps {
  forecast?: ForecastResponse;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface BreakdownLineProps {
  label: string;
  value: number;
  sign: '+' | '−';
  note?: string;
}

export interface CompositionBarProps {
  forecast: ForecastResponse;
}

export interface ForecastOverrides {
  components?: Partial<ForecastResponse['freeBalance']['components']>;
  total?: number;
  confidence?: ForecastResponse['freeBalance']['confidence'];
  informedBills?: ForecastResponse['freeBalance']['informedBills'];
}

export interface VersusAverageNote {
  text: string;
  className: string;
}

export interface CategoryRowProps {
  name: string;
  amount: number;
  share: number;
  note?: VersusAverageNote | null;
}

export interface SpendingByCategorySectionProps {
  insights?: FinancialInsights;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface SpendingHistorySectionProps {
  insights?: FinancialInsights;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export interface InsightsPanelProps {
  insights: FinancialInsights;
}

export interface SubscriptionRowProps {
  candidate: SubscriptionCandidate;
}

export interface InsightsTestWrapperProps {
  children: ReactNode;
}
