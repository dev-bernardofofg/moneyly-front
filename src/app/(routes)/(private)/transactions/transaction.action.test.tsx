import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';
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

const wrapper = ({ children }: { children: ReactNode }) => (
  <NuqsTestingAdapter>{children}</NuqsTestingAdapter>
);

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

    act(() => result.current.setAccountFilter('account-1'));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, accountId: 'account-1' })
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
    act(() => result.current.setAccountFilter('account-1'));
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
    act(() => result.current.setAccountFilter('account-1'));

    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '2026-11-20',
        type: 'expense',
        accountId: 'account-1',
      })
    );
  });
});
