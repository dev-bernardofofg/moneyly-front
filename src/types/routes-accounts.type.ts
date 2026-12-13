import type { Account } from '@/api/generated/types/Account';

export interface AccountPeriodSummaryProps {
  accountId: string;
  isCard: boolean;
}

export interface SavingsYieldNoteProps {
  account: Account;
}
