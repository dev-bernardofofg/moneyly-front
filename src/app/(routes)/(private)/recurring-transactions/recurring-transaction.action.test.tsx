import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRecurringTransactionsAction } from './recurring-transaction.action';

const mocks = vi.hoisted(() => ({ isFetching: false, isPlaceholderData: false }));

vi.mock('@/hooks/use-pagination', () => ({
  usePagination: () => ({
    paginationParams: { page: 1, limit: 10 },
    setPaginationParams: vi.fn(),
  }),
}));
vi.mock('@/api/generated/hooks/recurring-transactions/recurring-transactions', () => ({
  useGetRecurringTransactions: () => ({
    data: undefined,
    isLoading: false,
    isFetching: mocks.isFetching,
    isPlaceholderData: mocks.isPlaceholderData,
    isLoadingError: false,
    refetch: vi.fn(),
  }),
}));
vi.mock('@/api/generated/hooks/categories/categories', () => ({
  useGetCategories: () => ({ data: { data: [{ id: 'category-1', name: 'Contas' }] } }),
}));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({
    nameById: new Map([['account-1', 'Conta Azul']]),
    defaultAccountId: 'account-1',
  }),
}));

const run = () => renderHook(() => useRecurringTransactionsAction()).result.current;

describe('useRecurringTransactionsAction', () => {
  it('keeps the rows on screen while the same page is read again', () => {
    mocks.isFetching = true;

    expect(run().isLoading).toBe(false);
  });

  it('is loading while the rows shown are of another page', () => {
    mocks.isPlaceholderData = true;

    expect(run().isLoading).toBe(true);
  });

  it('names the categories and accounts for the table', () => {
    expect(run().names).toEqual({
      categoryNames: new Map([['category-1', 'Contas']]),
      accountNames: new Map([['account-1', 'Conta Azul']]),
      defaultAccountId: 'account-1',
    });
  });
});
