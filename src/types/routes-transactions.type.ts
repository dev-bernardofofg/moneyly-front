import type { Transaction } from '@/api/generated';
import type { GetTransactionsQueryParamsTypeEnumKey } from '@/api/generated/types/GetTransactions';
import type { BaseTableOptions } from '@/types/components-tables.type';

export interface AccountFilterProps {
  value?: string;
  onChange: (accountId: string | undefined) => void;
  className?: string;
}

export interface TransactionTableProps extends BaseTableOptions {
  transactions: Transaction[];
  isLoading: boolean;
  emptyState?: React.ReactNode;
}

export interface CardUnpostedLineProps {
  amount: number;
}

export interface TransactionTypeFilterProps {
  value?: GetTransactionsQueryParamsTypeEnumKey;
  onChange: (value?: GetTransactionsQueryParamsTypeEnumKey) => void;
}

export interface ITransactionEmptyStateProps {
  hasFilters: boolean;
  hasPeriod: boolean;
  onClearFilters: () => void;
  onShowAllPeriods: () => void;
  onCreate: () => void;
}
