import { SidebarProvider } from '@/components/ui/sidebar';
import type { IHeaderTitleMockProps } from '@/types/components-layout.type';
import type {
  HistoryBill,
  ICardAccountMock,
  ICardHistoryMock,
  ICardHistoryMockParams,
  IOpenBillMock,
} from '@/types/routes-card-bills.type';
import type { ICardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CardBillsPage from './page';

const mocks = vi.hoisted(() => ({
  accounts: [] as ICardAccountMock[],
  bills: [] as IOpenBillMock[],
  billsError: false,
  billsRefetch: vi.fn(),
  historyParams: vi.fn(),
  history: undefined as ICardHistoryMock | undefined,
  historyLoading: false,
  historyError: false,
  historyStale: false,
  historyRefetch: vi.fn(),
  request: vi.fn(),
}));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: IHeaderTitleMockProps) => <h1>{title}</h1>,
}));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ accounts: mocks.accounts, isLoading: false, isError: false }),
}));
vi.mock('@/api/generated/hooks/overview/overview', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetOverviewCardBills: () => ({
    data: mocks.billsError ? undefined : { data: { total: 0, bills: mocks.bills } },
    isError: mocks.billsError,
    refetch: mocks.billsRefetch,
  }),
  useGetOverviewCardBillsHistory: (params: ICardHistoryMockParams) => {
    mocks.historyParams(params);
    return {
      data: mocks.history && { data: mocks.history },
      isLoading: mocks.historyLoading,
      isError: mocks.historyError,
      isPlaceholderData: mocks.historyStale,
      refetch: mocks.historyRefetch,
    };
  },
}));

const INTER = '3f2b8c1e-5a4d-4e8a-9b1f-2c6d7e8f9a0b';
const NUBANK = '7a1c9d2e-3b4f-4a6c-8d5e-1f0a2b3c4d5e';
const DEC = '2026-12-07T03:00:00.000Z';
const JAN = '2027-01-07T03:00:00.000Z';

const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
  <NuqsTestingAdapter hasMemory>
    <QueryClientProvider client={new QueryClient()}>
      <SidebarProvider>{children}</SidebarProvider>
    </QueryClientProvider>
  </NuqsTestingAdapter>
);

const card = (id: string, name: string) => ({ id, name, type: 'credit_card', isActive: true });
const bill = (dueDate: string, status: HistoryBill['status']): HistoryBill => ({
  dueDate,
  status,
  total: 52944,
  installments: 52944,
  other: 0,
  informed: null,
  payment: null,
  projected: 52944,
  categories: [{ categoryId: 'shop', name: 'Compras', amount: 52944 }],
});
const history = (accountId: string, bills: HistoryBill[]) => ({
  accountId,
  bills,
  installmentItems: [
    {
      title: 'LG',
      amount: 52944,
      count: 5,
      remaining: 211776,
      installments: [{ number: 2, dueDate: JAN, projected: true, amount: 52944 }],
    },
  ],
});
const renderPage = () => render(<CardBillsPage />, { wrapper });
const headings = () =>
  screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

beforeEach(() => {
  mocks.accounts = [card(INTER, 'Crédito Inter')];
  mocks.bills = [{ accountId: INTER, total: 52944, dueDate: JAN }];
  mocks.history = history(INTER, [bill(DEC, 'closed'), bill(JAN, 'open')]);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.billsError = false;
  mocks.historyLoading = false;
  mocks.historyError = false;
  mocks.historyStale = false;
});

describe('CardBillsPage', () => {
  it('opens on the card with the largest open bill', () => {
    mocks.accounts = [card(NUBANK, 'Crédito Nubank'), card(INTER, 'Crédito Inter')];
    mocks.bills = [
      { accountId: NUBANK, total: 19946, dueDate: JAN },
      { accountId: INTER, total: 233637, dueDate: JAN },
    ];
    renderPage();

    expect(screen.getByRole('heading', { name: 'Faturas' })).toBeInTheDocument();
    expect(mocks.historyParams).toHaveBeenLastCalledWith({ accountId: INTER });
    expect(screen.getByRole('button', { name: /^Crédito Inter/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('shows the cards, the months, the bill and the installments in this order', () => {
    renderPage();

    expect(headings()).toEqual(['Mês a mês', 'Fatura de janeiro de 2027', 'Parcelas em andamento']);
    const tile = screen.getByRole('button', { name: /^Crédito Inter/ });
    const months = screen.getByRole('heading', { name: 'Mês a mês' });
    expect(tile.compareDocumentPosition(months) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('opens the bill of the month that was clicked', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Fatura de dezembro/ }));

    // A anterior sai antes de a nova entrar.
    expect(
      await screen.findByRole('heading', { name: 'Fatura de dezembro de 2026' })
    ).toBeInTheDocument();
  });

  it('keeps the cards and offers to try again when the history fails', () => {
    mocks.history = undefined;
    mocks.historyError = true;
    renderPage();

    expect(screen.getByRole('button', { name: /^Crédito Inter/ })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o histórico das faturas.'
    );
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(mocks.historyRefetch).toHaveBeenCalled();
  });

  it('keeps the history and offers to try again when the card bills fail', () => {
    mocks.billsError = true;
    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as faturas dos cartões.'
    );
    expect(
      screen.getByRole('button', { name: /^Crédito Inter, fatura indisponível/ })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mês a mês' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(mocks.billsRefetch).toHaveBeenCalled();
  });

  it('shows the skeleton while loading, not an empty card', () => {
    mocks.history = undefined;
    mocks.historyLoading = true;
    renderPage();

    expect(screen.getByLabelText('Carregando histórico')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma compra parcelada neste cartão.')).not.toBeInTheDocument();
  });

  it('dims the previous card while the next one loads', () => {
    mocks.historyStale = true;
    renderPage();

    const months = screen.getByRole('heading', { name: 'Mês a mês' });
    expect(months.closest('[aria-busy="true"]')).toHaveClass('opacity-60');
  });

  it('takes no payment on the previous card while the next one loads', async () => {
    mocks.accounts = [card(INTER, 'Crédito Inter'), card(NUBANK, 'Crédito Nubank')];
    mocks.historyStale = true;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Crédito Nubank/ }));
    const pay = screen.getByRole('button', { name: 'Marcar como paga' });
    await act(async () => pay.click());

    expect(mocks.request).not.toHaveBeenCalled();
    expect(pay.closest('[inert]')).not.toBeNull();
  });

  it('names the card of the bill on screen, not the one being loaded', () => {
    mocks.accounts = [card(INTER, 'Crédito Inter'), card(NUBANK, 'Crédito Nubank')];
    mocks.historyStale = true;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Crédito Nubank/ }));

    const title = screen.getByRole('heading', { name: 'Fatura de janeiro de 2027' });
    expect(title.parentElement).toHaveTextContent('Crédito Inter');
  });

  it('sends to the accounts page when there is no card', () => {
    mocks.accounts = [{ id: 'conta', name: 'Inter', type: 'checking', isActive: true }];
    mocks.history = undefined;
    renderPage();

    expect(screen.getByText(/Nenhum cartão cadastrado/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cadastre um cartão' })).toHaveAttribute(
      'href',
      '/accounts'
    );
    expect(screen.queryByText('A pagar')).not.toBeInTheDocument();
  });

  it('tells how to get projected installments when the card has none', () => {
    mocks.history = { ...history(INTER, [bill(JAN, 'open')]), installmentItems: [] };
    renderPage();

    expect(
      screen.getByText(
        'Parcelas previstas aparecem depois de importar uma fatura em PDF deste cartão.'
      )
    ).toBeInTheDocument();
  });

  it('works with a single bill', () => {
    mocks.history = history(INTER, [bill(JAN, 'open')]);
    renderPage();

    expect(screen.getByRole('button', { name: /^Fatura de janeiro/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('heading', { name: 'Fatura de janeiro de 2027' })).toBeInTheDocument();
  });

  it('has no bill to detail when the history is empty', () => {
    mocks.history = { accountId: INTER, bills: [], installmentItems: [] };
    renderPage();

    expect(headings()).toEqual(['Parcelas em andamento']);
  });
});
