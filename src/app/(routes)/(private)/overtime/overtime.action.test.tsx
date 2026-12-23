import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOvertimeAction } from './overtime.action';

const mocks = vi.hoisted(() => ({
  listParams: vi.fn(),
  summaryParams: vi.fn(),
}));

vi.mock('@/api/generated/hooks/overtime/overtime', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetOvertime: (params: object) => {
    mocks.listParams(params);
    return { data: undefined, isLoading: false, isFetching: false };
  },
  useGetOvertimeSummary: (params: object) => {
    mocks.summaryParams(params);
    return { data: undefined, isLoading: false };
  },
}));

const wrapper = (searchParams: string) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <NuqsTestingAdapter searchParams={searchParams}>{children}</NuqsTestingAdapter>
  );
  return Wrapper;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  mocks.listParams.mockClear();
  mocks.summaryParams.mockClear();
});

describe('useOvertimeAction', () => {
  it('starts on the current month and sends it to the list and the summary', () => {
    const { result } = renderHook(() => useOvertimeAction(), { wrapper: wrapper('') });

    expect(result.current.monthYear).toEqual({ month: 12, year: 2026 });
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ month: 12, year: 2026, companyId: undefined })
    );
    expect(mocks.summaryParams).toHaveBeenLastCalledWith({ month: 12, year: 2026 });
  });

  it('sends the chosen month to the list and the summary', () => {
    const { result } = renderHook(() => useOvertimeAction(), { wrapper: wrapper('') });

    act(() => result.current.setMonthYear({ month: 1, year: 2027 }));

    expect(result.current.monthYear).toEqual({ month: 1, year: 2027 });
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ month: 1, year: 2027 })
    );
    expect(mocks.summaryParams).toHaveBeenLastCalledWith({ month: 1, year: 2027 });
  });

  it('goes back to page 1 when the month changes', () => {
    const { result } = renderHook(() => useOvertimeAction(), {
      wrapper: wrapper('?page=3&limit=10'),
    });
    expect(result.current.paginationParams.page).toBe(3);

    act(() => result.current.setMonthYear({ month: 11, year: 2026 }));

    expect(result.current.paginationParams.page).toBe(1);
    expect(mocks.listParams).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
  });

  it('sends the chosen company to the list and goes back to page 1', async () => {
    const { result } = renderHook(() => useOvertimeAction(), {
      wrapper: wrapper('?page=3&limit=10'),
    });
    await waitFor(() => expect(result.current.paginationParams.page).toBe(3));

    act(() => result.current.setCompanyFilter('company-1'));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, companyId: 'company-1' })
    );
  });

  it('asks for every company when the filter goes back to all', () => {
    const { result } = renderHook(() => useOvertimeAction(), { wrapper: wrapper('') });
    act(() => result.current.setCompanyFilter('company-1'));

    act(() => result.current.setCompanyFilter('all'));

    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ companyId: undefined })
    );
  });

  it('keeps the initial month when the real month turns', () => {
    const { result, rerender } = renderHook(() => useOvertimeAction(), { wrapper: wrapper('') });
    expect(result.current.monthYear).toEqual({ month: 12, year: 2026 });

    vi.setSystemTime(new Date('2027-01-01T12:00:00Z'));
    rerender();

    expect(result.current.monthYear).toEqual({ month: 12, year: 2026 });
    expect(mocks.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ month: 12, year: 2026 })
    );
  });
});
