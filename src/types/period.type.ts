import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';

export interface PeriodNavigatorProps {
  periods: FinancialPeriodSummary[];
  selectedPeriodId: string;
  onPeriodSelect: (periodId: string) => void;
  loading?: boolean;
  disabled?: boolean;
}

export interface IPeriodSlotProps {
  disabled?: boolean;
}

export interface PeriodParams {
  periodId?: string;
}

// Limites em yyyy-MM-dd (dia de São Paulo).
export interface PeriodBounds {
  startDay: string;
  today: string;
}
