import { act, cleanup, renderHook } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePagination } from './use-pagination';
import { usePeriods } from './use-periods';

const mocks = vi.hoisted(() => ({ setSelectedPeriodId: vi.fn() }));

vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({
    selectedPeriodId: 'period-1',
    setSelectedPeriodId: mocks.setSelectedPeriodId,
    periods: [],
    setPeriods: vi.fn(),
    loading: false,
    setLoading: vi.fn(),
  }),
}));
vi.mock('@/api/generated/hooks/user/user', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetUserFinancialPeriods: () => ({ data: undefined, isLoading: false }),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <NuqsTestingAdapter searchParams="?page=6&limit=20">{children}</NuqsTestingAdapter>
);

afterEach(() => {
  cleanup();
  mocks.setSelectedPeriodId.mockClear();
});

describe('usePeriods', () => {
  it('goes back to page 1 when the user picks another period, keeping the page size', () => {
    const { result } = renderHook(() => ({ periods: usePeriods(), pagination: usePagination() }), {
      wrapper,
    });
    expect(result.current.pagination.paginationParams.page).toBe(6);

    act(() => result.current.periods.onPeriodSelect('period-2'));

    expect(mocks.setSelectedPeriodId).toHaveBeenCalledWith('period-2');
    expect(result.current.pagination.paginationParams).toEqual({ page: 1, limit: 20 });
  });

  it('does not touch the page when the period only hydrates', () => {
    const { result } = renderHook(() => ({ periods: usePeriods(), pagination: usePagination() }), {
      wrapper,
    });

    expect(result.current.pagination.paginationParams.page).toBe(6);
  });
});
