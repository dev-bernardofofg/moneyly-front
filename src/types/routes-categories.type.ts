import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { BaseTableOptions } from '@/types/components-tables.type';

export interface CategoryTableProps extends BaseTableOptions {
  categories: Category[];
  isLoading: boolean;
}

export interface CategoryOriginProps {
  category: Category;
}
