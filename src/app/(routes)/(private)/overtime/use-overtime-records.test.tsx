import { getGetOvertimeQueryKey } from '@/api/generated/hooks/overtime/overtime';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchOvertimeRecords } from './overtime-records';
import { useOvertimeRecords } from './use-overtime-records';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));

const pageOf = (ids: string[], hasNext: boolean) => ({
  success: true,
  data: ids.map((id) => ({ id })),
  pagination: { hasNext },
});

let client: QueryClient;

const renderRecords = () =>
  renderHook(() => useOvertimeRecords(), {
    wrapper: ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.request.mockResolvedValue(pageOf(['a'], false));
});

afterEach(() => {
  cleanup();
  client.clear();
  mocks.request.mockReset();
  onlineManager.setOnline(true);
});

describe('useOvertimeRecords', () => {
  it('asks the history without month with limit 100', async () => {
    const { result } = renderRecords();

    expect(result.current.records).toBeNull();
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.records).toEqual([{ id: 'a' }]));
    expect(mocks.request).toHaveBeenCalledTimes(1);
    expect(mocks.request.mock.calls[0][0].params).toEqual({ page: 1, limit: 100 });
  });

  it('follows the next page', async () => {
    mocks.request
      .mockResolvedValueOnce(pageOf(['a'], true))
      .mockResolvedValueOnce(pageOf(['b'], false));
    const { result } = renderRecords();

    await waitFor(() => expect(result.current.records).toEqual([{ id: 'a' }, { id: 'b' }]));
    expect(mocks.request.mock.calls[1][0].params).toEqual({ page: 2, limit: 100 });
  });

  it('fails as a whole when a page fails, and retries from the start', async () => {
    mocks.request
      .mockResolvedValueOnce(pageOf(['a'], true))
      .mockRejectedValueOnce(new Error('page 2'));
    const { result } = renderRecords();

    await waitFor(() => expect(result.current.hasError).toBe(true));
    expect(result.current.records).toBeNull();

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.records).toEqual([{ id: 'a' }]));
    expect(result.current.hasError).toBe(false);
  });

  it('keeps the error, busy, while retrying a failed first load', async () => {
    mocks.request.mockRejectedValueOnce(new Error('down'));
    const { result } = renderRecords();
    await waitFor(() => expect(result.current.hasError).toBe(true));
    mocks.request.mockReturnValue(new Promise(() => {}));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.isRetrying).toBe(true));
    expect(result.current.hasError).toBe(true);
  });

  it('refetches after invalidating the overtime key', async () => {
    const { result } = renderRecords();
    await waitFor(() => expect(result.current.records).toEqual([{ id: 'a' }]));

    mocks.request.mockResolvedValue(pageOf(['a', 'b'], false));
    await act(() => client.invalidateQueries({ queryKey: getGetOvertimeQueryKey() }));

    await waitFor(() => expect(result.current.records).toHaveLength(2));
  });

  it('keeps what is on screen when a reload fails', async () => {
    const { result } = renderRecords();
    await waitFor(() => expect(result.current.records).toEqual([{ id: 'a' }]));

    mocks.request.mockRejectedValue(new Error('offline'));
    await act(() => client.invalidateQueries({ queryKey: getGetOvertimeQueryKey() }));

    expect(mocks.request).toHaveBeenCalledTimes(2);
    expect(result.current.records).toEqual([{ id: 'a' }]);
    expect(result.current.hasError).toBe(false);
  });

  it('reports an error when the first load is paused offline', async () => {
    onlineManager.setOnline(false);
    const { result } = renderRecords();

    expect(result.current.hasError).toBe(true);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.records).toBeNull();
    expect(mocks.request).not.toHaveBeenCalled();

    act(() => onlineManager.setOnline(true));

    await waitFor(() => expect(result.current.records).toEqual([{ id: 'a' }]));
    expect(result.current.hasError).toBe(false);
  });

  it('aborts the running load when the screen unmounts', async () => {
    mocks.request.mockReturnValue(new Promise(() => {}));
    const { unmount } = renderRecords();
    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(1));
    const { signal } = mocks.request.mock.calls[0][0];

    unmount();

    expect(signal?.aborted).toBe(true);
  });
});

describe('fetchOvertimeRecords', () => {
  it('sends the filters on every page', async () => {
    mocks.request
      .mockResolvedValueOnce(pageOf(['a'], true))
      .mockResolvedValueOnce(pageOf(['b'], false));

    await fetchOvertimeRecords({ month: 12, year: 2026, companyId: 'company-a' });

    expect(mocks.request.mock.calls.map(([config]) => config.params)).toEqual([
      { month: 12, year: 2026, companyId: 'company-a', page: 1, limit: 100 },
      { month: 12, year: 2026, companyId: 'company-a', page: 2, limit: 100 },
    ]);
  });

  it('passes the abort signal to every page', async () => {
    mocks.request
      .mockResolvedValueOnce(pageOf(['a'], true))
      .mockResolvedValueOnce(pageOf(['b'], false));
    const { signal } = new AbortController();

    await fetchOvertimeRecords({}, signal);

    expect(mocks.request.mock.calls.map(([config]) => config.signal)).toEqual([signal, signal]);
  });
});
