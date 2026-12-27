import type { Transaction } from '@/api/generated';
import type { GetTransactionsQueryParamsTypeEnumKey } from '@/api/generated/types/GetTransactions';
import type { IBaseTableOptions } from '@/types/components-tables.type';

// Dias yyyy-MM-dd, os dois inclusivos.
export interface IDateRange {
  from: string;
  to: string;
}

export interface ITransactionFilters {
  type?: GetTransactionsQueryParamsTypeEnumKey;
  account?: string;
  category?: string;
}

export interface ICategoryFilterChipProps {
  categoryId: string;
  rows: Transaction[];
  onRemove: () => void;
  className?: string;
}

export interface IAccountFilterProps {
  value?: string;
  onChange: (accountId: string | undefined) => void;
  className?: string;
}

export interface ITransactionTableProps extends IBaseTableOptions {
  transactions: Transaction[];
  isLoading: boolean;
  emptyState?: React.ReactNode;
}

export interface ICardUnpostedLineProps {
  amount: number;
}

export interface ITransactionTypeFilterProps {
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

export interface IDateRangeFilterProps {
  value?: IDateRange;
  onChange: (value: IDateRange | undefined) => void;
  className?: string;
}
