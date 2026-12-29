import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import type { IMutationMockOptions } from '@/types/forms.type';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCategoryAction } from './category.action';

const { deleteMutate, invalidateQueries } = vi.hoisted(() => ({
  deleteMutate: vi.fn(),
  invalidateQueries: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries } }));
vi.mock('@/hooks/use-pagination', () => ({
  usePagination: () => ({ paginationParams: { page: 1, limit: 10 }, setPaginationParams: vi.fn() }),
}));
vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({ isLoading: false, isFetching: false }),
  useDeleteCategoriesDeleteId: (options: IMutationMockOptions) => {
    deleteMutate.mockImplementation(options.mutation.onSuccess);
    return { isPending: false, mutate: deleteMutate };
  },
}));

afterEach(cleanup);

describe('useCategoryAction', () => {
  it('refreshes every screen after hiding or removing a category', () => {
    const { result } = renderHook(() => useCategoryAction());

    result.current.categoryActions.mutate({ id: 'c1' });

    const keys = invalidateQueries.mock.calls.map(([filters]) => filters.queryKey);
    for (const key of categoryDataQueryKeys()) expect(keys).toContainEqual(key);
  });
});
