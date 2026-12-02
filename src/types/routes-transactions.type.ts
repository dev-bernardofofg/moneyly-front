import type { Transaction } from '@/api/generated';
import type { BaseTableOptions } from '@/types/components-tables.type';

export interface AccountFilterProps {
  value?: string;
  onChange: (accountId: string | undefined) => void;
  className?: string;
}

export interface TransactionTableProps extends BaseTableOptions {
  transactions: Transaction[];
  isLoading: boolean;
}
