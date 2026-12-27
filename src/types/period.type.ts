import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';

export interface IPeriodNavigatorProps {
  periods: FinancialPeriodSummary[];
  selectedPeriodId: string;
  onPeriodSelect: (periodId: string) => void;
  loading?: boolean;
  disabled?: boolean;
}

export interface IPeriodSlotProps {
  disabled?: boolean;
}

export interface IPeriodParams {
  periodId?: string;
}

// Limites em yyyy-MM-dd (dia de São Paulo).
export interface IPeriodBounds {
  startDay: string;
  today: string;
}
