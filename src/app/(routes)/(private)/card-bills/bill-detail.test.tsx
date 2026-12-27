import type {
  HistoryBill,
  HistoryInstallmentItem,
  IBillDetailProps,
} from '@/types/routes-card-bills.type';
import type { CardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render as baseRender, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BillDetail } from './bill-detail';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));

const bill = (dueDate: string, overrides: Partial<HistoryBill>): HistoryBill => ({
  dueDate,
  status: 'closed',
  total: 0,
  installments: 0,
  other: 0,
  informed: null,
  payment: null,
  projected: 0,
  categories: [],
  ...overrides,
});

const november = bill('2026-11-07T03:00:00.000Z', { total: 551925 });
const december = bill('2026-12-07T03:00:00.000Z', {
  total: 728523,
  installments: 273677,
  payment: { paidAt: '2026-12-09T12:00:00.000Z', source: 'manual' },
  categories: [{ categoryId: 'food', name: 'Alimentação', amount: 728523 }],
});
const january = bill('2027-01-07T03:00:00.000Z', {
  status: 'open',
  total: 233637,
  informed: 233637,
  projected: 52944,
  categories: [{ categoryId: 'shop', name: 'Compras', amount: 52944 }],
});
const february = bill('2027-02-07T03:00:00.000Z', {
  status: 'projected',
  total: 52944,
  installments: 52944,
  projected: 52944,
  categories: [{ categoryId: 'shop', name: 'Compras', amount: 52944 }],
});

const items: HistoryInstallmentItem[] = [
  {
    title: 'LG',
    amount: 52944,
    count: 5,
    remaining: 158832,
    installments: [
      { number: 2, dueDate: january.dueDate, projected: true, amount: 52944 },
      { number: 3, dueDate: february.dueDate, projected: true, amount: 52944 },
    ],
  },
];

const onMarked = vi.fn();
const props: Omit<IBillDetailProps, 'bill'> = {
  accountId: 'inter',
  cardName: 'Crédito Inter',
  bills: [november, december, january, february],
  items,
  owedDue: january.dueDate,
  onMarked,
};

const wrapper = ({ children }: CardBillsTestWrapperProps) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);
const render = (ui: React.ReactElement) => baseRender(ui, { wrapper });
const button = () => screen.queryByRole('button', { name: /Marcar|Desfazer/ });

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('BillDetail', () => {
  it('shows categories for a bill with purchases and installments for a projected one', () => {
    const { rerender } = render(<BillDetail {...props} bill={december} />);
    expect(screen.getByText('Alimentação')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Desfazer pagamento' })).toBeInTheDocument();

    rerender(<BillDetail {...props} bill={february} />);
    expect(screen.getByText('3/5')).toBeInTheDocument();
    expect(screen.getByText('Só as parcelas já conhecidas.')).toBeInTheDocument();
    expect(button()).not.toBeInTheDocument();
  });

  it('adds up the listed lines: the API caps the installments at the bill total', () => {
    const capped = { ...january, installments: 10000, projected: 0 };
    render(<BillDetail {...props} bill={capped} />);

    expect(screen.getByText(/R\$\s529,44 são parcelas/)).toBeInTheDocument();
  });

  it('tells the month, the due date, the change and the part in installments', () => {
    render(<BillDetail {...props} bill={december} />);

    expect(screen.getByRole('heading', { name: 'Fatura de dezembro de 2026' })).toBeInTheDocument();
    expect(screen.getByText('paga em 09/12')).toBeInTheDocument();
    expect(screen.getByText('vence 07/12')).toBeInTheDocument();
    expect(screen.getByText('32%')).toBeInTheDocument();
    expect(screen.getByText('que nov')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s2\.736,77 são parcelas/)).toBeInTheDocument();
  });

  it('lists the installments of a bill with purchases in a closed disclosure', () => {
    render(<BillDetail {...props} bill={{ ...january, projected: 0, installments: 52944 }} />);

    const summary = screen.getByText(/R\$\s529,44 são parcelas/);
    const disclosure = summary.closest('details');
    expect(disclosure).not.toBeNull();
    expect(disclosure).not.toHaveAttribute('open');
    expect(disclosure).toContainElement(screen.getByText('LG'));
    expect(disclosure).toContainElement(screen.getByText('2/5'));
  });

  it('keeps the plain line when no purchase is known for the installments of the bill', () => {
    render(<BillDetail {...props} items={[]} bill={december} />);

    expect(screen.getByText(/são parcelas/).closest('details')).toBeNull();
  });

  it('keeps a single legend when the month changes', () => {
    const { rerender } = render(<BillDetail {...props} bill={december} />);
    rerender(<BillDetail {...props} bill={{ ...january, projected: 0 }} />);
    rerender(<BillDetail {...props} bill={december} />);

    expect(screen.getAllByRole('list')).toHaveLength(1);
  });

  it('keeps the installment position out of the part that is cut', () => {
    render(<BillDetail {...props} bill={february} />);

    expect(screen.getByText('3/5').closest('.truncate')).toBeNull();
  });

  it('says the value was informed and closes the sum with the part without detail', () => {
    render(<BillDetail {...props} bill={january} />);

    expect(screen.getByText('2/5')).toBeInTheDocument();
    expect(screen.getByText('Não detalhado')).toBeInTheDocument();
    expect(screen.getByText('R$ 1.806,93')).toBeInTheDocument();
    expect(
      screen.getByText('Valor informado por você. O detalhe vem ao importar a fatura.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeInTheDocument();
  });

  it('leaves a category below zero out of the bar and keeps it in the legend', () => {
    const refunded = bill(december.dueDate, {
      total: 900,
      categories: [
        { categoryId: 'food', name: 'Alimentação', amount: 1000 },
        { categoryId: 'shop', name: 'Compras', amount: -100 },
      ],
    });
    const { container } = render(<BillDetail {...props} bill={refunded} />);

    expect(screen.getByText('Compras')).toBeInTheDocument();
    expect(screen.getByText('−R$ 1,00', { exact: false })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="breakdown-bar"] > span')).toHaveLength(1);
  });

  it('shows the legend without the bar when the total is not above zero', () => {
    const refunded = bill(december.dueDate, {
      total: 0,
      categories: [
        { categoryId: 'food', name: 'Alimentação', amount: 1000 },
        { categoryId: 'shop', name: 'Compras', amount: -1000 },
      ],
    });
    const { container } = render(<BillDetail {...props} bill={refunded} />);

    expect(screen.getByText('Alimentação')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="breakdown-bar"]')).toBeNull();
  });

  it('does not offer to mark the open bill when the owed one is unknown', () => {
    render(<BillDetail {...props} owedDue={null} bill={january} />);

    expect(button()).not.toBeInTheDocument();
  });

  it('tells the screen when the bill is marked as paid', async () => {
    mocks.request.mockResolvedValue({});
    render(<BillDetail {...props} bill={january} />);

    fireEvent.click(screen.getByRole('button', { name: 'Marcar como paga' }));

    await waitFor(() => expect(onMarked).toHaveBeenCalledTimes(1));
  });
});
