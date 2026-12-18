import type { FinancialPeriodListItem } from '@/api/generated/types/FinancialPeriodListItem';
import type { ReactNode } from 'react';

export interface InitialConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export type OptionalStepKey = 'recurring';

export interface InitialConfigFormMockProps {
  onSuccess: () => void;
}

export interface RecurringFormMockProps {
  onSaved?: () => void;
}

export interface WrapperProps {
  children: ReactNode;
}

export interface ClosePeriodDialogProps {
  period: FinancialPeriodListItem;
  trigger: ReactNode;
}

export interface AdjustPeriodDialogProps extends ClosePeriodDialogProps {
  expectedEnd: string;
}

export interface ReopenPeriodDialogProps {
  trigger: ReactNode;
}
