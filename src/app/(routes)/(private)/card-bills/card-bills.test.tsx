import type { HistoryBill, HistoryInstallmentItem } from '@/types/routes-card-bills.type';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BillHistoryChart } from './bill-history-chart';
import { InstallmentItemsTable } from './installment-items-table';

vi.mock('@/components/evilcharts/charts/bar-chart', () => ({
  EvilBarChart: () => <div data-testid="chart" />,
}));

afterEach(cleanup);

const BILLS: HistoryBill[] = [
  {
    dueDate: '2026-12-07T03:00:00.000Z',
    status: 'closed',
    total: 728523,
    installments: 273677,
    other: 454846,
    informed: null,
    payment: { paidAt: '2026-12-04T12:00:00.000Z', source: 'manual' },
    projected: 0,
    categories: [],
  },
  {
    dueDate: '2027-01-07T03:00:00.000Z',
    status: 'open',
    total: 233637,
    installments: 95934,
    other: 137703,
    informed: 233637,
    payment: null,
    projected: 0,
    categories: [],
  },
  {
    dueDate: '2027-02-07T03:00:00.000Z',
    status: 'projected',
    total: 95934,
    installments: 95934,
    other: 0,
    informed: null,
    payment: null,
    projected: 0,
    categories: [],
  },
];

const ITEMS: HistoryInstallmentItem[] = [
  {
    title: 'LG',
    amount: 52944,
    count: 5,
    remaining: 211776,
    installments: [
      { number: 1, dueDate: '2026-12-07T03:00:00.000Z', projected: false, amount: 52944 },
      { number: 2, dueDate: '2027-01-07T03:00:00.000Z', projected: true, amount: 52944 },
    ],
  },
];

describe('BillHistoryChart', () => {
  it('gives the same numbers of the chart in a table for screen readers', () => {
    render(<BillHistoryChart bills={BILLS} />);

    const table = screen.getByRole('table', { name: 'Total de cada fatura' });
    const december = within(table).getByRole('row', { name: /dez\/26/ });
    expect(within(december).getByText('paga')).toBeInTheDocument();
    expect(within(december).getByText('R$ 7.285,23')).toBeInTheDocument();
    expect(within(december).getByText('R$ 2.736,77')).toBeInTheDocument();
    expect(within(table).getByRole('row', { name: /jan\/27\*/ })).toHaveTextContent('atual');
    expect(within(table).getByRole('row', { name: /fev\/27\*/ })).toHaveTextContent('prevista');
  });

  it('explains the mark of the bills that are not closed', () => {
    render(<BillHistoryChart bills={BILLS} />);

    expect(screen.getByText('* fatura atual ou prevista')).toBeInTheDocument();
  });

  it('says a closed bill without payment is pending', () => {
    const [december] = BILLS;
    render(<BillHistoryChart bills={[{ ...december!, payment: null }]} />);

    const table = screen.getByRole('table', { name: 'Total de cada fatura' });
    expect(within(table).getByRole('row', { name: /dez\/26/ })).toHaveTextContent('pendente');
  });
});

describe('InstallmentItemsTable', () => {
  it('shows each purchase with the installment that falls on each bill', () => {
    render(<InstallmentItemsTable bills={BILLS} items={ITEMS} />);

    const row = screen.getByRole('row', { name: /LG/ });
    expect(within(row).getByText('5x R$ 529,44')).toBeInTheDocument();
    expect(within(row).getByText('1/5')).toBeInTheDocument();
    expect(within(row).getByText('2/5*')).toBeInTheDocument();
    expect(within(row).getByText('—')).toBeInTheDocument();
  });

  it('tells the situation of each bill under its month', () => {
    render(<InstallmentItemsTable bills={BILLS} items={ITEMS} />);

    const table = screen.getByRole('table', { name: 'Parcelas de cada compra por fatura' });
    expect(within(table).getByRole('columnheader', { name: /dez\/26/ })).toHaveTextContent('paga');
    expect(within(table).getByRole('columnheader', { name: /jan\/27/ })).toHaveTextContent('atual');
    expect(within(table).getByRole('columnheader', { name: /fev\/27/ })).toHaveTextContent(
      'prevista'
    );
  });

  it('says in words that an installment is projected', () => {
    render(<InstallmentItemsTable bills={BILLS} items={ITEMS} />);

    const projected = screen.getByText('2/5*').closest('td')!;
    expect(within(projected).getByText('previsto')).toBeInTheDocument();
    expect(within(screen.getByText('1/5').closest('td')!).queryByText('previsto')).toBeNull();
  });

  it('says when the card has no installment purchases', () => {
    render(<InstallmentItemsTable bills={BILLS} items={[]} />);

    expect(screen.getByText('Nenhuma compra parcelada neste cartão.')).toBeInTheDocument();
  });
});
