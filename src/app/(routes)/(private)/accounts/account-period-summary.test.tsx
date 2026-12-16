import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountPeriodSummary } from './account-period-summary';

vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: '11111111-1111-1111-1111-111111111111' }),
}));
vi.mock('@/api/generated/hooks/transactions/transactions', () => ({
  useGetTransactions: () => ({
    data: { summary: { totalExpense: 303029, totalIncome: 0 } },
    isLoading: false,
  }),
}));

afterEach(cleanup);

describe('AccountPeriodSummary', () => {
  it('names the card total after the bill that closes in the period', () => {
    render(<AccountPeriodSummary accountId="inter" isCard />);

    expect(screen.getByText('Fatura que fecha neste período')).toBeInTheDocument();
    expect(screen.getByText('R$ 3.030,29')).toBeInTheDocument();
  });
});
