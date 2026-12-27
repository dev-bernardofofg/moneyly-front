import type { IWrapperProps } from '@/types/components-dialogs.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePeriodChange } from './use-period-change';

const { steps } = vi.hoisted(() => ({ steps: [] as string[] }));

vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ setSelectedPeriodId: (id: string) => steps.push(`select ${id}`) }),
}));

describe('usePeriodChange', () => {
  it('refetches the period list before selecting, then invalidates the rest', async () => {
    const queryClient = new QueryClient();
    vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(async (filters) => {
      if (filters) steps.push(`invalidate ${String(filters.queryKey)}`);
      else steps.push('invalidate all');
    });
    const wrapper = ({ children }: IWrapperProps) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => usePeriodChange(), { wrapper });

    await result.current('aberto');

    expect(steps).toEqual([
      'invalidate /user/financial-periods',
      'select aberto',
      'invalidate all',
    ]);
  });
});
