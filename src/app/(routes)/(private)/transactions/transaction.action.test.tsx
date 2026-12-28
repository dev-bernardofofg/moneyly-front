import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import {
  NuqsTestingAdapter,
  withNuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from 'nuqs/adapters/testing';
import type { IWrapperProps } from '@/types/components-dialogs.type';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTransactionsAction } from './transaction.action';

const mocks = vi.hoisted(() => ({ listParams: vi.fn() }));

vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: 'period-1' }),
}));
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetTransactions: (params: object) => {
    mocks.listParams(params);
    return { data: undefined, isLoading: false, isFetching: false };
  },
}));

const RANGE = { from: '2026-11-20', to: '2026-12-10' };
const ACCOUNT = '3f2b8c1e-5a4d-4e8a-9b1f-2c6d7e8f9a0b';
const CATEGORY = '7a1c9d2e-3b4f-4a6c-8d5e-1f0a2b3c4d5e';

const wrapper = ({ children }: IWrapperProps) => (
  <NuqsTestingAdapter hasMemory>{children}</NuqsTestingAdapter>
);

const renderAt = (searchParams: string, onUrlUpdate?: OnUrlUpdateFunction) =>
  renderHook(() => useTransactionsAction(), {
    wrapper: withNuqsTestingAdapter({ searchParams, onUrlUpdate, hasMemory: true }),
  });

// O estado da URL do nuqs é global entre testes: cada teste parte da página 6 de forma explícita.
const renderOnPage6 = async () => {
  const hook = renderHook(() => useTransactionsAction(), { wrapper });
  act(() => {
    void hook.result.current.setPaginationParams({ page: 6 });
  });
  await waitFor(() => expect(hook.result.current.paginationParams.page).toBe(6));
  return hook;
};

afterEach(() => {
  cleanup();
  mocks.listParams.mockClear();
});

describe('useTransactionsAction', () => {
  it('goes back to page 1 when the type filter changes', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setTypeFilter('expense'));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, type: 'expense' })
    );
  });

  it('goes back to page 1 when the account filter changes', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setAccountFilter(ACCOUNT));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, accountId: ACCOUNT })
    );
  });

  it('goes back to page 1 when all periods is switched on', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setAllPeriods(true));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, periodId: undefined })
    );
  });

  it('goes back to page 1 when all periods is switched off', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setAllPeriods(false));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, periodId: 'period-1' })
    );
  });

  it('clears type and account, goes back to page 1 and keeps the period', async () => {
    const { result } = await renderOnPage6();
    act(() => result.current.setTypeFilter('expense'));
    act(() => result.current.setAccountFilter(ACCOUNT));
    act(() => {
      void result.current.setPaginationParams({ page: 6 });
    });
    await waitFor(() => expect(result.current.paginationParams.page).toBe(6));
    expect(result.current.hasFilters).toBe(true);

    act(() => result.current.clearFilters());

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(result.current.hasFilters).toBe(false);
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        type: undefined,
        accountId: undefined,
        periodId: 'period-1',
      })
    );
  });

  it('clears the date range with the other filters', async () => {
    const { result } = await renderOnPage6();
    expect(result.current.hasFilters).toBe(false);

    act(() => result.current.setDateRange(RANGE));
    expect(result.current.hasFilters).toBe(true);
    act(() => result.current.clearFilters());

    expect(result.current.hasFilters).toBe(false);
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ periodId: 'period-1', startDate: undefined, endDate: undefined })
    );
  });

  it('swaps the period for the date range and goes back to page 1', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setDateRange(RANGE));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        periodId: undefined,
        startDate: '2026-11-20',
        endDate: '2026-12-10',
      })
    );
  });

  it('goes back to the selected period when the range is cleared', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setDateRange(RANGE));
    act(() => result.current.setDateRange(undefined));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ periodId: 'period-1', startDate: undefined, endDate: undefined })
    );
  });

  it('keeps only one of all periods and the date range active', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setAllPeriods(true));
    act(() => result.current.setDateRange(RANGE));
    expect(result.current.allPeriods).toBe(false);

    act(() => result.current.setAllPeriods(true));
    expect(result.current.dateRange).toBeUndefined();
  });

  it('combines the range with type and account', async () => {
    const { result } = await renderOnPage6();

    act(() => result.current.setDateRange(RANGE));
    act(() => result.current.setTypeFilter('expense'));
    act(() => result.current.setAccountFilter(ACCOUNT));

    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '2026-11-20',
        type: 'expense',
        accountId: ACCOUNT,
      })
    );
  });
});

describe('useTransactionsAction filters in the URL', () => {
  it('sends the type, account and category of the URL to the API', () => {
    const { result } = renderAt(`?type=expense&account=${ACCOUNT}&category=${CATEGORY}`);

    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'expense', accountId: ACCOUNT, category: CATEGORY })
    );
    expect(result.current.typeFilter).toBe('expense');
    expect(result.current.accountFilter).toBe(ACCOUNT);
    expect(result.current.categoryFilter).toBe(CATEGORY);
  });

  it('ignores invalid values of the URL', () => {
    const { result } = renderAt('?type=lixo&account=lixo&category=lixo');

    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: undefined, accountId: undefined, category: undefined })
    );
    expect(result.current.hasFilters).toBe(false);
  });

  it('counts the category alone as a filter', () => {
    const { result } = renderAt(`?category=${CATEGORY}`);

    expect(result.current.hasFilters).toBe(true);
  });

  it('removes the category and goes back to page 1', async () => {
    const { result } = renderAt(`?category=${CATEGORY}&page=6`);

    act(() => result.current.removeCategoryFilter());

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, category: undefined })
    );
  });

  it('changes the filter and the page in one navigation, replacing the history', async () => {
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
    const { result } = renderAt('?page=6', onUrlUpdate);

    act(() => result.current.setTypeFilter('expense'));

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate).toHaveBeenCalledTimes(1);
    expect(onUrlUpdate.mock.calls[0][0].options.history).toBe('replace');
    expect(onUrlUpdate.mock.calls[0][0].searchParams.get('type')).toBe('expense');
    expect(mocks.listParams).not.toHaveBeenCalledWith(
      expect.objectContaining({ page: 6, type: 'expense' })
    );
  });

  it('orders by amount from page 1, and keeps the order when the filters are cleared', async () => {
    const { result } = renderAt('?type=expense&page=6');
    expect(mocks.listParams).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'date' }));

    act(() => result.current.setSort('amount'));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, sort: 'amount' })
    );

    act(() => result.current.clearFilters());

    await waitFor(() => expect(result.current.hasFilters).toBe(false));
    expect(result.current.sort).toBe('amount');
  });

  it('ignores an unknown order in the URL', () => {
    renderAt('?sort=lixo');

    expect(mocks.listParams).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'date' }));
  });

  it('takes the filters out of the URL when they are cleared', async () => {
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
    const { result } = renderAt(
      `?type=expense&account=${ACCOUNT}&category=${CATEGORY}&page=6`,
      onUrlUpdate
    );

    act(() => result.current.clearFilters());

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('');
    expect(result.current.hasFilters).toBe(false);
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        type: undefined,
        accountId: undefined,
        category: undefined,
      })
    );
  });
});
