import {
  getGetCategoriesHiddenQueryKey,
  getGetCategoriesQueryKey,
} from '@/api/generated/hooks/categories/categories';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import { transactionDataQueryKeys } from '@/api/transaction-data-query-keys';

// O nome da categoria aparece nos lançamentos e no previsto.
export const categoryDataQueryKeys = () => [
  getGetCategoriesQueryKey(),
  getGetCategoriesHiddenQueryKey(),
  ...transactionDataQueryKeys(),
  ...recurringDataQueryKeys(),
];
