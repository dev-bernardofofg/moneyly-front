import { getGetAccountsQueryKey } from '@/api/generated/hooks/accounts/accounts';
import { SidebarProvider } from '@/components/ui/sidebar';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosRequestConfig } from 'axios';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CardBillsPage from './page';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/components/layout/header', () => ({
  Header: () => <h1>Faturas</h1>,
}));

const INTER = '3f2b8c1e-5a4d-4e8a-9b1f-2c6d7e8f9a0b';
const NUBANK = '7a1c9d2e-3b4f-4a6c-8d5e-1f0a2b3c4d5e';
const JAN = '2027-01-07T03:00:00.000Z';

const card = (id: string, name: string) => ({ id, name, type: 'credit_card', isActive: true });
const accounts = [card(INTER, 'Crédito Inter'), card(NUBANK, 'Crédito Nubank')];
const openBills = {
  total: 52944,
  bills: [{ accountId: INTER, total: 52944, dueDate: JAN, closingDate: null, limit: null }],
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

const answer = async ({ url, params }: AxiosRequestConfig) => {
  if (url === '/accounts/') return { data: accounts };
  if (url === '/overview/card-bills') return { data: openBills };
  return { data: historyOf(String(params.accountId)) };
};

let client: QueryClient;

const renderPage = () =>
  render(
    <NuqsTestingAdapter hasMemory>
      <QueryClientProvider client={client}>
        <SidebarProvider>
          <CardBillsPage />
        </SidebarProvider>
      </QueryClientProvider>
    </NuqsTestingAdapter>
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

describe('CardBillsPage switching cards', () => {
  it('keeps the columns, so they move to the new amounts, and brings in a new bill', async () => {
    renderPage();
    const bill = await title();
    const column = () => screen.getByRole('button', { name: /^Fatura de janeiro de 2027/ });
    const before = column();

    fireEvent.click(screen.getByRole('button', { name: /^Crédito Nubank/ }));

    await waitFor(() => expect(bill).not.toBeInTheDocument());
    expect((await title()).parentElement).toHaveTextContent('Crédito Nubank');
    expect(column()).toBe(before);
  });

  it('takes no click on the bill that is leaving', async () => {
    renderPage();
    const bill = await title();
    expect(bill.closest('[inert]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Crédito Nubank/ }));

    await waitFor(() => expect(bill.closest('[aria-busy="false"] [inert]')).not.toBeNull());
    await waitFor(() => expect(bill).not.toBeInTheDocument());
    expect((await title()).closest('[inert]')).toBeNull();
  });

  it('closes the list of finished purchases', async () => {
    const finished = {
      title: 'TV',
      amount: 1000,
      count: 1,
      remaining: 0,
      installments: [{ number: 1, dueDate: JAN, projected: false, amount: 1000 }],
    };
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      const response = await answer(config);
      if (!config.url?.endsWith('/history')) return response;
      return { data: { ...response.data, installmentItems: [finished] } };
    });
    renderPage();
    fireEvent.click(await screen.findByText('Ver 1 concluída'));
    const list = () => screen.getByText('Ver 1 concluída').closest('details');
    list()!.open = true;

    fireEvent.click(screen.getByRole('button', { name: /^Crédito Nubank/ }));

    await waitFor(() => expect(list()).not.toHaveAttribute('open'));
  });
});

describe('CardBillsPage with a failing network', () => {
  it('says it could not load, not that there is no card, when offline', async () => {
    onlineManager.setOnline(false);
    renderPage();

    expect(await screen.findByText('Não foi possível carregar os cartões.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    expect(screen.queryByText(/Nenhum cartão cadastrado/)).not.toBeInTheDocument();
  });

  it('tells what is missing when only the accounts are cached and it is offline', async () => {
    client.setQueryData([...getGetAccountsQueryKey()], { data: accounts });
    onlineManager.setOnline(false);
    renderPage();

    expect(
      await screen.findByText('Não foi possível carregar o histórico das faturas.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Não foi possível carregar as faturas dos cartões.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Crédito Inter/ })).toBeInTheDocument();
  });

  it('drops the previous card and says so when switching cards offline', async () => {
    renderPage();
    await title();

    act(() => onlineManager.setOnline(false));
    fireEvent.click(screen.getByRole('button', { name: /^Crédito Nubank/ }));

    expect(
      await screen.findByText('Não foi possível carregar o histórico das faturas.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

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
