import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePeriods } from './use-periods';

const { context, query } = vi.hoisted(() => ({
  context: {
    selectedPeriodId: 'apagado' as string | null,
    setSelectedPeriodId: vi.fn(),
    periods: [{ id: 'aberto', isCurrent: true }],
    setPeriods: vi.fn(),
    loading: false,
    setLoading: vi.fn(),
  },
  query: {
    data: { data: [{ id: 'aberto', startDate: '2026-12-05T03:00:00.000Z', isCurrent: true }] },
    isLoading: false,
    isFetching: false,
  },
}));

vi.mock('@/contexts/period-provider', () => ({ usePeriod: () => context }));
vi.mock('@/api/generated/hooks/user/user', () => ({
  useGetUserFinancialPeriods: () => query,
}));

afterEach(() => {
  cleanup();
  context.setSelectedPeriodId.mockClear();
  context.selectedPeriodId = 'apagado';
  query.isFetching = false;
});

describe('usePeriods', () => {
  it('goes back to the current period when the selected one no longer exists', () => {
    renderHook(() => usePeriods());

    expect(context.setSelectedPeriodId).toHaveBeenCalledWith('aberto');
  });

  it('keeps the selection while the list is being fetched again', () => {
    query.isFetching = true;

    renderHook(() => usePeriods());

    expect(context.setSelectedPeriodId).not.toHaveBeenCalled();
  });
});
