import { Dialog } from '@/components/ui/dialog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdjustPeriodForm } from './adjust-period.form';

const { adjustMutate } = vi.hoisted(() => ({ adjustMutate: vi.fn() }));

vi.mock('@/api/generated/hooks/user/user', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePatchUserFinancialPeriodsOpen: () => ({ isPending: false, mutate: adjustMutate }),
}));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ setSelectedPeriodId: vi.fn() }),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-17T15:00:00.000Z'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('AdjustPeriodForm', () => {
  it('shows the current expected last day and sends the new one exclusive', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Dialog>
          <AdjustPeriodForm
            startDate="2026-12-05T03:00:00.000Z"
            expectedEnd="2027-01-05T03:00:00.000Z"
          />
        </Dialog>
      </QueryClientProvider>
    );

    // o leitor de tela precisa ouvir a data escolhida, não só o rótulo
    expect(
      screen.getByRole('button', { name: 'Fim previsto: 04 de janeiro de 2027' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(adjustMutate).toHaveBeenCalledTimes(1));
    expect(adjustMutate).toHaveBeenCalledWith({ data: { expectedEnd: '2027-01-05' } });
  });
});
