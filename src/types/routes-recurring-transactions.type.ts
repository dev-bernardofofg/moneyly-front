import type { RecurringTransaction } from '@/api/generated';
import type { IBaseTableOptions } from '@/types/components-tables.type';

export interface IRecurringTransactionTableProps extends IBaseTableOptions {
  recurringTransactions: RecurringTransaction[];
  isLoading: boolean;
}

export interface IRecurringSummaryProps {
  recurringTransactions: RecurringTransaction[];
  loading: boolean;
  unavailable?: boolean;
}
