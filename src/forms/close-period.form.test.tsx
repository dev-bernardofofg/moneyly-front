import { Dialog } from '@/components/ui/dialog';
import type { IMutationHookMockOptions } from '@/types/hooks.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClosePeriodForm } from './close-period.form';

const { closeMutate, setSelectedPeriodId } = vi.hoisted(() => ({
  closeMutate: vi.fn(),
  setSelectedPeriodId: vi.fn(),
}));

vi.mock('@/api/generated/hooks/user/user', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostUserFinancialPeriodsClose: (options: IMutationHookMockOptions) => ({
    isPending: false,
    mutate: (variables: unknown) => {
      closeMutate(variables);
      options.mutation.onSuccess({ data: { open: { id: 'novo' } } });
    },
  }),
}));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ setSelectedPeriodId }),
}));

const renderForm = (startDate = '2026-12-05T03:00:00.000Z') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Dialog>
        <ClosePeriodForm startDate={startDate} />
      </Dialog>
    </QueryClientProvider>
  );

const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Fechar período' }));

const pickDay = (field: RegExp, day: RegExp) => {
  fireEvent.click(screen.getByLabelText(field));
  fireEvent.click(screen.getByRole('button', { name: day }));
  fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-17T15:00:00.000Z'));
  closeMutate.mockClear();
  setSelectedPeriodId.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('ClosePeriodForm', () => {
  it('suggests the expected last day one month after the last day and sends it exclusive', async () => {
    renderForm();

    pickDay(/Último dia do período/, /15 de dezembro de 2026/);
    submit();

    await waitFor(() => expect(closeMutate).toHaveBeenCalledTimes(1));
    expect(closeMutate).toHaveBeenCalledWith({
      data: { lastDay: '2026-12-15', expectedEnd: '2027-01-16' },
    });
    await waitFor(() => expect(setSelectedPeriodId).toHaveBeenCalledWith('novo'));
  });

  it('starts with today as the last day', async () => {
    renderForm();

    submit();

    await waitFor(() => expect(closeMutate).toHaveBeenCalledTimes(1));
    expect(closeMutate).toHaveBeenCalledWith({
      data: { lastDay: '2026-12-17', expectedEnd: '2027-01-18' },
    });
  });

  it('keeps the expected day the user picked when the last day changes', async () => {
    renderForm();

    pickDay(/Fim previsto do próximo período/, /20 de dezembro de 2026/);
    pickDay(/Último dia do período/, /15 de dezembro de 2026/);
    submit();

    await waitFor(() => expect(closeMutate).toHaveBeenCalledTimes(1));
    expect(closeMutate).toHaveBeenCalledWith({
      data: { lastDay: '2026-12-15', expectedEnd: '2026-12-21' },
    });
  });

  it('asks for the last day again when the selected one is clicked off', async () => {
    renderForm();

    pickDay(/Último dia do período/, /, 17 de dezembro de 2026/);
    submit();

    expect(await screen.findByText('Informe o último dia')).toBeInTheDocument();
    expect(closeMutate).not.toHaveBeenCalled();
  });

  it('explains why a period that starts tomorrow cannot be closed yet', () => {
    renderForm('2026-12-18T03:00:00.000Z');

    expect(screen.getByText(/começa em 18\/12/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Fechar período' })).not.toBeInTheDocument();
  });
});
