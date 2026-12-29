import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOvertimeAction } from './overtime.action';
import { answerOvertime, HISTORY, shiftRecord } from './overtime.fixtures';

const mocks = vi.hoisted(() => ({ request: vi.fn(), invalidate: vi.fn() }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries: mocks.invalidate } }));

let client: QueryClient;

const renderAction = async (searchParams = '') => {
  const view = renderHook(() => useOvertimeAction(), {
    wrapper: ({ children }: PropsWithChildren) => (
      <NuqsTestingAdapter searchParams={searchParams} hasMemory>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </NuqsTestingAdapter>
    ),
  });
  await waitFor(() => expect(view.result.current.isLoading).toBe(false));
  await waitFor(() => expect(view.result.current.companies).not.toBeNull());
  return view;
};

const listRequests = () =>
  mocks.request.mock.calls.filter(([config]) => config.url === '/overtime/');

const ids = (records: OvertimeRecord[]) => records.map((record) => record.id);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-18T15:00:00Z');
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.request.mockImplementation(answerOvertime());
});

afterEach(() => {
  cleanup();
  client.clear();
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe('useOvertimeAction', () => {
  it('starts on the current month', async () => {
    const { result } = await renderAction();

    expect(result.current.monthYear).toEqual({ month: 12, year: 2026 });
    expect(result.current.today).toBe('2026-12-18');
    expect(ids(result.current.records)).toEqual(['2026-12-12-cambui', '2026-12-10-farol']);
    expect(result.current.history).toHaveLength(8);
    expect(result.current.selectedDay).toBe('2026-12-12');
  });

  it('changes month without a new request', async () => {
    const { result } = await renderAction();

    act(() => result.current.setMonthYear({ month: 11, year: 2026 }));

    expect(ids(result.current.records)).toEqual(['2026-11-05-farol']);
    expect(listRequests()).toHaveLength(1);
  });

  // Destino com 2 páginas: o corte do render não esconde a volta à página 1.
  it('goes back to the first page when the month changes', async () => {
    const { result } = await renderAction('?page=2&limit=1');
    expect(result.current.paginationParams.page).toBe(2);

    act(() => result.current.setMonthYear({ month: 10, year: 2026 }));

    await waitFor(() => expect(result.current.paginationParams.totalPages).toBe(2));
    expect(result.current.paginationParams.page).toBe(1);
  });

  it('goes back to the first page when the filter changes', async () => {
    const extra = shiftRecord({ day: '2026-12-04', hours: 1 });
    mocks.request.mockImplementation(answerOvertime([...HISTORY, extra]));
    const { result } = await renderAction('?page=2&limit=1');

    act(() => result.current.toggleCompany('farol'));

    expect(result.current.paginationParams.totalPages).toBe(2);
    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
  });

  it('goes back to the first page when the filter is cleared', async () => {
    const extra = shiftRecord({ day: '2026-12-04', hours: 1 });
    mocks.request.mockImplementation(answerOvertime([...HISTORY, extra]));
    const { result } = await renderAction('?limit=1');
    act(() => result.current.toggleCompany('farol'));
    act(() => result.current.pickDay('2026-12-04'));
    await waitFor(() => expect(result.current.paginationParams.page).toBe(2));

    act(() => result.current.clearCompany());

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
  });

  it('resets the filter when the month lacks the company', async () => {
    const { result } = await renderAction();

    act(() => result.current.toggleCompany('cambui'));
    expect(result.current.companyId).toBe('cambui');
    expect(ids(result.current.records)).toEqual(['2026-12-12-cambui']);
    expect(result.current.slices.map((slice) => slice.companyId)).toEqual(['farol', 'cambui']);

    act(() => result.current.setMonthYear({ month: 11, year: 2026 }));
    expect(result.current.companyId).toBeNull();
    expect(ids(result.current.records)).toEqual(['2026-11-05-farol']);

    act(() => result.current.setMonthYear({ month: 12, year: 2026 }));
    expect(result.current.companyId).toBeNull();
  });

  // Apagar, editar ou trocar de mês: a escolha que perdeu o efeito não volta sozinha.
  it('does not bring back a filter whose last shift of the month left', async () => {
    let records = HISTORY;
    mocks.request.mockImplementation((config) => answerOvertime(records)(config));
    const { result } = await renderAction('?page=2&limit=1');
    act(() => result.current.toggleCompany('cambui'));

    records = HISTORY.filter((record) => record.id !== '2026-12-12-cambui');
    await act(async () => {
      await client.invalidateQueries();
    });
    await waitFor(() => expect(result.current.slices).toHaveLength(1));
    records = HISTORY;
    await act(async () => {
      await client.invalidateQueries();
    });
    await waitFor(() => expect(result.current.slices).toHaveLength(2));

    expect(result.current.companyId).toBeNull();
  });

  it('goes back to the first page when the last filtered shift is removed', async () => {
    const extra = shiftRecord({ day: '2026-12-04', hours: 1 });
    let records = [...HISTORY, extra];
    mocks.request.mockImplementation((config) => answerOvertime(records)(config));
    const { result } = await renderAction('?limit=1');
    act(() => result.current.toggleCompany('cambui'));
    // A URL fica numa página que o filtro não tem: o corte do render esconde até ele cair.
    act(() => {
      result.current.setPaginationParams({ page: 2 });
    });

    records = records.filter((record) => record.id !== '2026-12-12-cambui');
    act(() => result.current.removeRecord('2026-12-12-cambui'));
    await act(async () => {
      await client.invalidateQueries();
    });

    await waitFor(() => expect(result.current.companyId).toBeNull());
    expect(result.current.paginationParams).toMatchObject({ page: 1, totalPages: 2 });
  });

  it('stays on the held day when its only shift leaves, until the month changes', async () => {
    let records = HISTORY;
    mocks.request.mockImplementation((config) => answerOvertime(records)(config));
    const { result } = await renderAction();

    act(() => result.current.holdDay());
    records = HISTORY.filter((record) => record.id !== '2026-12-12-cambui');
    await act(async () => {
      await client.invalidateQueries();
    });
    await waitFor(() => expect(result.current.records).toHaveLength(1));

    expect(result.current.selectedDay).toBe('2026-12-12');
    expect(result.current.pickedDay).toBeNull();

    act(() => result.current.setMonthYear({ month: 11, year: 2026 }));
    act(() => result.current.setMonthYear({ month: 12, year: 2026 }));
    expect(result.current.selectedDay).toBe('2026-12-10');
  });

  it('keeps a removed company filterable and clearable', async () => {
    const { result } = await renderAction();
    act(() => result.current.setMonthYear({ month: 10, year: 2026 }));

    act(() => result.current.toggleCompany('mares'));

    expect(result.current.companyId).toBe('mares');
    expect(ids(result.current.records)).toEqual(['2026-10-06-mares']);
    expect(ids(result.current.scopedRecords)).toEqual(['2026-10-06-mares']);

    act(() => result.current.clearCompany());
    expect(result.current.companyId).toBeNull();
    expect(result.current.records).toHaveLength(2);

    act(() => result.current.toggleCompany('mares'));
    act(() => result.current.toggleCompany('mares'));
    expect(result.current.companyId).toBeNull();
  });

  it('goes back to all when the filtered company is removed', async () => {
    const { result } = await renderAction();
    act(() => result.current.toggleCompany('cambui'));
    act(() => result.current.pickDay('2026-12-12'));

    act(() => result.current.forgetRemovedCompany('farol'));
    expect(result.current.companyId).toBe('cambui');

    act(() => result.current.forgetRemovedCompany('cambui'));
    expect(result.current.companyId).toBeNull();
    expect(result.current.pickedDay).toBeNull();
  });

  it('goes to the page of the picked day', async () => {
    const { result } = await renderAction('?limit=1');

    act(() => result.current.pickDay('2026-12-10'));

    await waitFor(() => expect(result.current.paginationParams.page).toBe(2));
    expect(result.current.pickedDay).toBe('2026-12-10');
    expect(result.current.selectedDay).toBe('2026-12-10');
    expect(ids(result.current.pageRecords)).toEqual(['2026-12-10-farol']);

    act(() => result.current.setMonthYear({ month: 11, year: 2026 }));

    expect(result.current.pickedDay).toBeNull();
    expect(result.current.selectedDay).toBe('2026-11-05');
  });

  it('opens the page of the default day without picking it', async () => {
    const { result } = await renderAction('?page=2&limit=1');

    act(() => result.current.openDayPage());

    await waitFor(() => expect(result.current.paginationParams.page).toBe(1));
    expect(result.current.pickedDay).toBeNull();
  });

  it('forgets the picked day when the filter changes', async () => {
    const { result } = await renderAction();
    act(() => result.current.pickDay('2026-12-10'));

    act(() => result.current.toggleCompany('cambui'));

    expect(result.current.pickedDay).toBeNull();
    expect(result.current.selectedDay).toBe('2026-12-12');
  });

  it('cuts a page above the last one', async () => {
    const { result } = await renderAction('?page=9&limit=10');

    expect(result.current.paginationParams).toEqual({
      page: 1,
      limit: 10,
      total: 2,
      totalPages: 1,
    });
    expect(result.current.pageRecords).toHaveLength(2);
  });

  it('keeps the month when the real month turns', async () => {
    const { result, rerender } = await renderAction();

    vi.setSystemTime('2027-01-01T12:00:00Z');
    rerender();

    expect(result.current.monthYear).toEqual({ month: 12, year: 2026 });
    expect(result.current.today).toBe('2026-12-18');
  });

  it('removes a shift and refreshes the history and the free balance', async () => {
    const { result } = await renderAction();

    act(() => result.current.removeRecord('2026-12-10-farol'));

    await waitFor(() => expect(mocks.invalidate).toHaveBeenCalled());
    const removal = mocks.request.mock.calls.find(([config]) => config.method === 'DELETE');
    expect(removal?.[0].url).toBe('/overtime/2026-12-10-farol');
    const keys = mocks.invalidate.mock.calls.map(([filters]) => filters.queryKey[0]);
    expect(keys).toEqual(expect.arrayContaining(['/overtime/', '/overview/forecast']));
    expect(keys).not.toContain('/overtime/summary');
  });
});
