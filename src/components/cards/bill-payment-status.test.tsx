import { useGetOverviewCardBills } from '@/api/generated/hooks/overview/overview';
import type { CardBillsTestWrapperProps, DashboardBill } from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BillPaymentStatus } from './bill-payment-status';

const mocks = vi.hoisted(() => ({ request: vi.fn(), error: vi.fn() }));

// Só o HTTP é falso: o que se testa depende de como o TanStack chama os callbacks.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: mocks.error } }));

const BILL = {
  accountId: 'card',
  dueDate: '2026-12-20T03:00:00.000Z',
  payment: null,
  total: 700,
} as DashboardBill;

let client = new QueryClient();

const wrapper = ({ children }: CardBillsTestWrapperProps) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const markAsPaid = () => fireEvent.click(screen.getByRole('button', { name: 'Marcar como paga' }));

afterEach(() => {
  cleanup();
  client = new QueryClient();
  vi.resetAllMocks();
});

const Watched = () => {
  useGetOverviewCardBills();
  return <BillPaymentStatus bill={BILL} />;
};

describe('BillPaymentStatus while the screen refreshes', () => {
  it('stays busy until the bills come back, so the same bill is not marked twice', async () => {
    let refresh = () => {};
    mocks.request
      .mockResolvedValueOnce({ data: { total: 0, bills: [] } })
      .mockResolvedValueOnce({})
      .mockImplementationOnce(() => new Promise<void>((resolve) => (refresh = () => resolve())));
    render(<Watched />, { wrapper });
    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(1));

    markAsPaid();
    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(3));
    expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeDisabled();

    await act(async () => refresh());
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeEnabled()
    );
  });
});

describe('BillPaymentStatus after leaving and coming back', () => {
  it('is still busy with the payment in flight, but only for that bill', async () => {
    mocks.request.mockImplementation(() => new Promise<void>(() => {}));
    const { rerender } = render(<BillPaymentStatus key="dec" bill={BILL} />, { wrapper });
    markAsPaid();
    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(1));

    const other = { ...BILL, dueDate: '2027-01-20T03:00:00.000Z' };
    rerender(<BillPaymentStatus key="jan" bill={other} />);
    expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeEnabled();

    rerender(<BillPaymentStatus key="other-card" bill={{ ...BILL, accountId: 'other' }} />);
    expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeEnabled();

    rerender(<BillPaymentStatus key="dec" bill={BILL} />);
    expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeDisabled();
  });
});

describe('BillPaymentStatus for screen readers', () => {
  it('announces the payment and then the undo', async () => {
    mocks.request.mockResolvedValue({});
    const paid = {
      ...BILL,
      payment: { paidAt: '2026-12-20T03:00:00.000Z', source: 'manual' },
    } as DashboardBill;
    const { rerender } = render(<BillPaymentStatus bill={BILL} />, { wrapper });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    markAsPaid();
    rerender(<BillPaymentStatus bill={paid} />);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Fatura marcada como paga')
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Desfazer pagamento' }));
    rerender(<BillPaymentStatus bill={BILL} />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Pagamento desfeito'));

    mocks.request.mockRejectedValue(new Error('offline'));
    await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
    markAsPaid();
    await waitFor(() => expect(mocks.error).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});

describe('BillPaymentStatus onMarked', () => {
  it('tells the screen once the mark succeeds, even after it is gone', async () => {
    let answer = () => {};
    mocks.request.mockImplementationOnce(
      () => new Promise<void>((resolve) => (answer = () => resolve()))
    );
    const onMarked = vi.fn();
    const { unmount } = render(<BillPaymentStatus bill={BILL} onMarked={onMarked} />, { wrapper });

    markAsPaid();
    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(1));
    expect(onMarked).not.toHaveBeenCalled();
    unmount();
    await act(async () => answer());

    await waitFor(() => expect(onMarked).toHaveBeenCalledTimes(1));
  });

  it('says nothing when marking fails', async () => {
    mocks.request.mockRejectedValue(new Error('offline'));
    const onMarked = vi.fn();
    render(<BillPaymentStatus bill={BILL} onMarked={onMarked} />, { wrapper });

    markAsPaid();

    await waitFor(() => expect(mocks.error).toHaveBeenCalledTimes(1));
    expect(onMarked).not.toHaveBeenCalled();
  });
});
