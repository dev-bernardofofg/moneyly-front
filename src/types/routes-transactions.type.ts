import type { Transaction, TransactionListItem } from '@/api/generated';
import type { PutTransactionsIdBody } from '@/api/generated/hooks/moneylyAPI.schemas';
import type {
  GetTransactionsQueryParamsSortEnumKey,
  GetTransactionsQueryParamsTypeEnumKey,
} from '@/api/generated/types/GetTransactions';
import type { IBaseTableOptions } from '@/types/components-tables.type';
import type { LucideIcon } from 'lucide-react';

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
  transactions: TransactionListItem[];
  isLoading: boolean;
  emptyState?: React.ReactNode;
  sort: GetTransactionsQueryParamsSortEnumKey;
  onSortChange: (sort: GetTransactionsQueryParamsSortEnumKey) => void;
  categoryFilter?: string;
  // A linha saiu da lista com o foco dentro dela.
  onRowLeave: () => void;
}

export interface ITransactionCategoryMenuProps extends Pick<
  ITransactionTableProps,
  'categoryFilter' | 'onRowLeave'
> {
  transaction: TransactionListItem;
}

export interface ITransactionTagsPopoverProps {
  transaction: TransactionListItem;
}

export interface ITransactionMobileCardProps {
  transaction: TransactionListItem;
  accountName: string;
  showDate: boolean;
}

export type IPatchTransactionInput = Pick<PutTransactionsIdBody, 'category' | 'tags'>;

export interface ICategoryStyle {
  Icon: LucideIcon;
  color: string;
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
