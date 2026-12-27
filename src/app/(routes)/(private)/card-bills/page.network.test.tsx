import { SidebarProvider } from '@/components/ui/sidebar';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CardBillsPage from './page';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

const JAN = '2027-01-07T03:00:00.000Z';

const card = (id: string, name: string) => ({ id, name, type: 'credit_card', isActive: true });
const accounts = [card('inter', 'Crédito Inter'), card('nubank', 'Crédito Nubank')];
const openBills = {
  total: 52944,
  bills: [{ accountId: 'inter', total: 52944, dueDate: JAN, closingDate: null, limit: null }],
};
const historyOf = (accountId: string) => ({
  accountId,
  bills: [
    {
      dueDate: JAN,
      status: 'open',
      total: 52944,
      installments: 0,
      other: 52944,
      informed: null,
      payment: null,
      projected: 0,
      categories: [{ categoryId: 'shop', name: 'Compras', amount: 52944 }],
    },
  ],
  installmentItems: [],
});

const answer = async ({ url, params }: { url: string; params?: { accountId: string } }) => {
  if (url === '/accounts/') return { data: accounts };
  if (url === '/overview/card-bills') return { data: openBills };
  return { data: historyOf(String(params?.accountId)) };
};

let client: QueryClient;

const renderPage = () =>
  render(
    <QueryClientProvider client={client}>
      <SidebarProvider>
        <CardBillsPage />
      </SidebarProvider>
    </QueryClientProvider>
  );

const title = () => screen.findByRole('heading', { name: 'Fatura de janeiro de 2027' });

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.request.mockImplementation(answer);
});

afterEach(() => {
  cleanup();
  client.clear();
  onlineManager.setOnline(true);
  vi.resetAllMocks();
});

describe('CardBillsPage with a failing network', () => {
  it('offers to try again when the accounts fail', async () => {
    mocks.request.mockRejectedValue(new Error('500'));
    renderPage();
    await screen.findByText('Não foi possível carregar os cartões.');
    expect(screen.queryByText(/Nenhum cartão cadastrado/)).not.toBeInTheDocument();

    mocks.request.mockImplementation(answer);
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await title()).toBeInTheDocument();
  });

  it('keeps the data on screen under the notice when a refetch fails', async () => {
    renderPage();
    await title();

    mocks.request.mockRejectedValue(new Error('500'));
    await act(() => client.refetchQueries());

    expect(
      await screen.findByText('Não foi possível carregar o histórico das faturas.')
    ).toBeInTheDocument();
    expect(await title()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Crédito Inter, R\$/ })).toBeInTheDocument();
  });
});
