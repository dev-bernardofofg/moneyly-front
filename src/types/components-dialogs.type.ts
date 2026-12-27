import type { FinancialPeriodListItem } from '@/api/generated/types/FinancialPeriodListItem';
import type { ReactNode } from 'react';

export interface IInitialConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export type OptionalStepKey = 'recurring';

export interface IInitialConfigFormMockProps {
  onSuccess: () => void;
}

export interface IRecurringFormMockProps {
  onSaved?: () => void;
}

export interface IWrapperProps {
  children: ReactNode;
}

export interface IClosePeriodDialogProps {
  period: FinancialPeriodListItem;
  trigger: ReactNode;
}

export interface IAdjustPeriodDialogProps extends IClosePeriodDialogProps {
  expectedEnd: string;
}
