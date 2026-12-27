import { getGetAccountsQueryKey } from '@/api/generated/hooks/accounts/accounts';
import { SWAP_FADE_LEAVE_MS } from '@/components/motions/swap-fade.constant';
import { SidebarProvider } from '@/components/ui/sidebar';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosRequestConfig } from 'axios';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CardBillsPage from './page';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/components/layout/header', () => ({
  Header: () => <h1>Faturas</h1>,
}));

const JAN = '2027-01-07T03:00:00.000Z';
const FEB = '2027-02-07T03:00:00.000Z';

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

const answer = async ({ url, params }: AxiosRequestConfig) => {
  if (url === '/accounts/') return { data: accounts };
  if (url === '/overview/card-bills') return { data: openBills };
  return { data: historyOf(String(params.accountId)) };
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
  vi.useRealTimers();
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

describe('CardBillsPage changing the month with a payment in flight', () => {
  it('ends on the chosen month when the answer arrives while the paid bill is leaving', async () => {
    let answerPayment = () => {};
    let isPaid = false;
    const [january] = historyOf(accounts[0].id).bills;
    const february = { ...january, dueDate: FEB, total: 31000, other: 31000, categories: [] };
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.method === 'POST') {
        await new Promise<void>((resolve) => {
          answerPayment = resolve;
        });
        isPaid = true;
        return { data: {} };
      }
      if (config.url === '/overview/card-bills') {
        const [owed] = openBills.bills;
        return { data: { ...openBills, bills: [{ ...owed, dueDate: isPaid ? FEB : JAN }] } };
      }
      if (!config.url?.endsWith('/history')) return answer(config);
      const payment = isPaid ? { source: 'manual', paidAt: JAN } : null;
      return { data: { ...historyOf(accounts[0].id), bills: [{ ...january, payment }, february] } };
    });
    renderPage();
    const paid = await title();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const details = () => screen.getAllByRole('heading', { name: /^Fatura de/ });
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como paga' }));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(mocks.request).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'POST', data: { dueDate: '2027-01-07' } })
    );

    fireEvent.click(screen.getByRole('button', { name: /^Fatura de fevereiro de 2027/ }));
    answerPayment();
    await act(() => vi.advanceTimersByTimeAsync(SWAP_FADE_LEAVE_MS / 2));

    // A resposta já está na tela, e o detalhe que sai continua sendo o de janeiro.
    expect(
      screen.getByRole('button', { name: /^Fatura de janeiro de 2027, .+, paga em/i })
    ).toBeInTheDocument();
    expect(details()).toEqual([paid]);
    expect(paid.closest('[inert]')).toHaveTextContent('R$ 529,44');

    await act(() => vi.advanceTimersByTimeAsync(SWAP_FADE_LEAVE_MS));

    const [chosen, ...others] = details();
    expect(others).toEqual([]);
    expect(chosen).toHaveTextContent('Fatura de fevereiro de 2027');
    expect(chosen.closest('[inert]')).toBeNull();
    expect(chosen.closest('.glass')).toHaveTextContent('R$ 310,00');
    expect(chosen.closest('.glass')).not.toHaveTextContent('R$ 529,44');

    // Paga a de janeiro, a devida é fevereiro: o botão ativo é o dela.
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como paga' }));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(mocks.request).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'POST', data: { dueDate: '2027-02-07' } })
    );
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
