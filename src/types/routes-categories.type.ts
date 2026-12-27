import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { IBaseTableOptions } from '@/types/components-tables.type';

export interface ICategoryTableProps extends IBaseTableOptions {
  categories: Category[];
  isLoading: boolean;
}

export interface ICategoryOriginProps {
  category: Category;
}
