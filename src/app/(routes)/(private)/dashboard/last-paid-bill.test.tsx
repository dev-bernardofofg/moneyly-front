import { TooltipProvider } from '@/components/ui/tooltip';
import type { ICardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LastPaidBill } from './last-paid-bill';

const { unmarkMutate } = vi.hoisted(() => ({ unmarkMutate: vi.fn() }));

vi.mock('@/api/generated/hooks/accounts/accounts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useDeleteAccountsIdBillPaymentDueDate: () => ({ mutate: unmarkMutate, isPending: false }),
}));

const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
  <QueryClientProvider client={new QueryClient()}>
    <TooltipProvider>{children}</TooltipProvider>
  </QueryClientProvider>
);

const lastPaid = {
  dueDate: '2026-09-05T03:00:00.000Z',
  total: 30000,
  payment: { paidAt: '2026-09-04T12:00:00.000Z', source: 'manual' as const },
};

afterEach(() => {
  cleanup();
  unmarkMutate.mockClear();
});

describe('LastPaidBill', () => {
  it('shows when the last bill was due and how much it was', () => {
    render(<LastPaidBill accountId="inter" name="Cartão Inter" lastPaid={lastPaid} />, { wrapper });

    expect(screen.getByText(/Última paga: 05\/09 · R\$\s?300,00/)).toBeInTheDocument();
  });

  it('undoes the payment of that due date', () => {
    render(<LastPaidBill accountId="inter" name="Cartão Inter" lastPaid={lastPaid} />, { wrapper });

    fireEvent.click(
      screen.getByRole('button', { name: 'Desfazer pagamento da fatura de 05/09 do Cartão Inter' })
    );

    expect(unmarkMutate).toHaveBeenCalledWith({ id: 'inter', dueDate: '2026-09-05' });
  });
});
