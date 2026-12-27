import type { ICardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTransactionsAction } from './transaction.action';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: 'period-1' }),
}));
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));

const LIST = { data: [{ id: '1' }], pagination: { total: 1, totalPages: 1 } };

const renderList = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
    <NuqsTestingAdapter>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NuqsTestingAdapter>
  );
  return { client, ...renderHook(() => useTransactionsAction(), { wrapper }) };
};

const renderLoadedList = async () => {
  mocks.request.mockResolvedValue(LIST);
  const hook = renderList();
  await waitFor(() => expect(hook.result.current.data).toEqual(LIST));
  return hook;
};

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  mocks.request.mockReset();
});

describe('useTransactionsAction offline', () => {
  it('reports an error when the list was never loaded and the connection is down', async () => {
    onlineManager.setOnline(false);

    const { result } = renderList();

    await waitFor(() => expect(result.current.hasError).toBe(true));
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it('reports an error when the filter changes while the connection is down', async () => {
    const { result } = await renderLoadedList();
    act(() => onlineManager.setOnline(false));

    act(() => result.current.setTypeFilter('expense'));

    await waitFor(() => expect(result.current.hasError).toBe(true));
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });

  it('keeps the loaded list when the connection drops and the list is fetched again', async () => {
    const { client, result } = await renderLoadedList();
    act(() => onlineManager.setOnline(false));

    // O TanStack avisa os observers num setTimeout(0): sem esperar, o hook ainda é o de antes.
    await act(async () => {
      void result.current.retry();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const fetchStatuses = client
      .getQueryCache()
      .findAll()
      .map((query) => query.state.fetchStatus);
    expect(fetchStatuses).toContain('paused');
    expect(result.current.hasError).toBe(false);
    expect(result.current.data).toEqual(LIST);
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
});
