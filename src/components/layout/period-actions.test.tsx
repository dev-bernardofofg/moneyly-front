import type { FinancialPeriodListItem } from '@/api/generated/types/FinancialPeriodListItem';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PeriodActions } from './period-actions';
import { PeriodOverdueBanner } from './period-overdue-banner';

const { reopenMutate, periods, reopen } = vi.hoisted(() => ({
  reopenMutate: vi.fn(),
  reopen: { isPending: false },
  periods: { data: [] as unknown[] },
}));

vi.mock('@/api/generated/hooks/user/user', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetUserFinancialPeriods: () => ({ data: { data: periods.data } }),
  usePostUserFinancialPeriodsReopen: () => ({
    isPending: reopen.isPending,
    mutate: reopenMutate,
  }),
}));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ setSelectedPeriodId: vi.fn() }),
}));

const open: FinancialPeriodListItem = {
  id: 'aberto',
  label: 'Dezembro 2026 - Janeiro 2027',
  startDate: '2026-12-05T03:00:00.000Z',
  endDate: '2027-01-05T03:00:00.000Z',
  transactionCount: 1,
  isCurrent: true,
  isOpen: true,
  expectedEnd: '2027-01-05T03:00:00.000Z',
  isOverdue: false,
};

const renderWithQuery = (node: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>);

beforeEach(() => {
  periods.data = [open];
  reopenMutate.mockClear();
  reopen.isPending = false;
});

afterEach(cleanup);

describe('PeriodActions', () => {
  it('asks for confirmation before undoing the last close', () => {
    renderWithQuery(<PeriodActions />);

    fireEvent.click(screen.getByRole('button', { name: 'Desfazer último fechamento' }));

    expect(reopenMutate).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar' }));
    expect(reopenMutate).toHaveBeenCalledTimes(1);
  });

  it('blocks a second undo while the first one runs', () => {
    reopen.isPending = true;
    renderWithQuery(<PeriodActions />);

    const undo = screen.getByRole('button', { name: 'Desfazer último fechamento' });
    expect(undo).toBeDisabled();
    expect(undo).toHaveAttribute('aria-busy', 'true');
  });

  it('offers close and adjust, and renders nothing without an open period', () => {
    renderWithQuery(<PeriodActions />);

    expect(screen.getByRole('button', { name: 'Fechar período' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajustar data prevista' })).toBeInTheDocument();

    cleanup();
    periods.data = [];
    renderWithQuery(<PeriodActions />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('PeriodOverdueBanner', () => {
  it('stays hidden while the expected date has not passed', () => {
    renderWithQuery(<PeriodOverdueBanner />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says on which day the period was expected to end and offers both actions', () => {
    periods.data = [{ ...open, isOverdue: true }];
    renderWithQuery(<PeriodOverdueBanner />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('O período previsto terminou em 04/01');
    expect(within(banner).getByRole('button', { name: 'Fechar período' })).toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: 'Ajustar data' })).toBeInTheDocument();
  });
});
