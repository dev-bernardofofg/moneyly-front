import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import {
  getGetCategoriesHiddenQueryKey,
  getGetCategoriesQueryKey,
} from '@/api/generated/hooks/categories/categories';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import { transactionDataQueryKeys } from '@/api/transaction-data-query-keys';
import { describe, expect, it } from 'vitest';

describe('categoryDataQueryKeys', () => {
  it('includes categories, entries and recurrences', () => {
    const keys = categoryDataQueryKeys();

    expect(keys).toContainEqual(getGetCategoriesQueryKey());
    expect(keys).toContainEqual(getGetCategoriesHiddenQueryKey());
    for (const key of transactionDataQueryKeys()) expect(keys).toContainEqual(key);
    for (const key of recurringDataQueryKeys()) expect(keys).toContainEqual(key);
  });
});
