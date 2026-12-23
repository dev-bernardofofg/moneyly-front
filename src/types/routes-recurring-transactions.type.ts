import type { RecurringTransaction } from '@/api/generated';
import type { BaseTableOptions } from '@/types/components-tables.type';

export interface RecurringTransactionTableProps extends BaseTableOptions {
  recurringTransactions: RecurringTransaction[];
  isLoading: boolean;
}

export interface RecurringSummaryProps {
  recurringTransactions: RecurringTransaction[];
  loading: boolean;
  unavailable?: boolean;
}
