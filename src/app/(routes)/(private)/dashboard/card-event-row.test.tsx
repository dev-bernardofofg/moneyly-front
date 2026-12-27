import type {
  ICardBillsTestWrapperProps,
  DashboardBill,
  ICalendarCell,
  ICalendarEntry,
} from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BillPaymentStatus } from '@/components/cards/bill-payment-status';
import { CardEventRow } from './card-event-row';
import { DayDetailDialog } from './day-detail-dialog';

const mocks = vi.hoisted(() => ({ request: vi.fn(), success: vi.fn(), error: vi.fn() }));

// Só o HTTP é falso: o que se testa depende de como o TanStack chama os callbacks.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

const ENTRY: ICalendarEntry = {
  kind: 'card_bill',
  name: 'Crédito Nubank',
  amount: 700,
  accountId: 'card',
  day: '2026-12-20',
  isPending: true,
};

const CELL: ICalendarCell = {
  day: '2026-12-25',
  inRange: true,
  isToday: true,
  isFuture: false,
  isPayday: false,
  isMissing: false,
  spent: 0,
  level: 0,
  entries: [ENTRY],
  bills: [],
  paidBills: [],
};

const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

const markAsPaid = () => fireEvent.click(screen.getByRole('button', { name: 'Marcar como paga' }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('marking a card event without a bill row', () => {
  it('offers to undo with the same card and day', async () => {
    mocks.request.mockResolvedValue({});
    render(<CardEventRow entry={ENTRY} onPaid={vi.fn()} />, { wrapper });

    markAsPaid();

    await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
    const [message, options] = mocks.success.mock.calls[0]!;
    expect(message).toBe('Fatura marcada como paga');
    expect(options.description).toBe('Crédito Nubank, vencimento 20/12');
    expect(options.action.label).toBe('Desfazer');
    expect(options.duration).toBeGreaterThan(4000);
    act(() => options.action.onClick());
    await waitFor(() =>
      expect(mocks.request).toHaveBeenLastCalledWith(
        expect.objectContaining({
          url: '/accounts/card/bill-payment/2026-12-20',
          method: 'DELETE',
        })
      )
    );
  });

  it('still offers and runs the undo after the row is gone', async () => {
    let answer = () => {};
    mocks.request.mockImplementationOnce(
      () => new Promise<void>((resolve) => (answer = () => resolve()))
    );
    const { unmount } = render(<CardEventRow entry={ENTRY} onPaid={vi.fn()} />, { wrapper });

    markAsPaid();
    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(1));
    unmount();
    await act(async () => answer());

    await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
    mocks.request.mockResolvedValue({});
    act(() => mocks.success.mock.calls[0]![1].action.onClick());
    await waitFor(() =>
      expect(mocks.request).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'DELETE' }))
    );
  });

  it('closes the day detail, so the toast can be reached', async () => {
    mocks.request.mockResolvedValue({});
    const onClose = vi.fn();
    render(
      <DayDetailDialog
        cell={CELL}
        expenses={[]}
        bills={[]}
        events={[]}
        nextPayment={null}
        onClose={onClose}
        onCloseAutoFocus={vi.fn()}
      />,
      { wrapper }
    );

    markAsPaid();

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledWith(CELL.day);
  });

  it('keeps the row and offers nothing when marking fails', async () => {
    mocks.request.mockRejectedValue(new Error('offline'));
    const onPaid = vi.fn();
    render(<CardEventRow entry={ENTRY} onPaid={onPaid} />, { wrapper });

    markAsPaid();

    await waitFor(() => expect(mocks.error).toHaveBeenCalledTimes(1));
    expect(mocks.success).not.toHaveBeenCalled();
    expect(onPaid).not.toHaveBeenCalled();
  });

  it('adds no toast to a bill row, which has its own undo', async () => {
    mocks.request.mockResolvedValue({});
    const bill = {
      accountId: 'card',
      dueDate: '2026-12-20T03:00:00.000Z',
      payment: null,
      total: 700,
    } as DashboardBill;
    render(<BillPaymentStatus bill={bill} />, { wrapper });

    markAsPaid();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeEnabled()
    );
    expect(mocks.request).toHaveBeenCalledTimes(1);
    expect(mocks.success).not.toHaveBeenCalled();
  });
});
