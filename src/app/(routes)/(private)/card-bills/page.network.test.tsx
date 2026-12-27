import { getGetAccountsQueryKey } from '@/api/generated/hooks/accounts/accounts';
import { SWAP_FADE_LEAVE_MS } from '@/components/motions/swap-fade.constant';
import { SidebarProvider } from '@/components/ui/sidebar';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosRequestConfig } from 'axios';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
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
const FEB = '2027-02-07T03:00:00.000Z';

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

describe('CardBillsPage marking a bill as paid', () => {
  const DEC = '2026-12-07T03:00:00.000Z';
  const FEB = '2027-02-07T03:00:00.000Z';
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  let isPaid = false;
  let isDecemberPaid = false;
  let succeed = () => {};
  let fail = () => {};
  let succeedUndo = () => {};

  const billOn = (dueDate: string, status: string) => ({
    ...historyOf(accounts[0].id).bills[0],
    dueDate,
    status,
  });

  // Depois de paga, a devida passa para a seguinte e a fatura volta com o pagamento.
  const answerPayment = async (config: AxiosRequestConfig) => {
    const { url, method, params } = config;
    if (method?.toUpperCase() === 'POST') {
      return new Promise((resolve, reject) => {
        succeed = () => {
          isPaid = true;
          resolve({});
        };
        fail = () => reject(new Error('500'));
      });
    }
    if (method?.toUpperCase() === 'DELETE') {
      return new Promise<object>((resolve) => {
        succeedUndo = () => {
          isPaid = false;
          resolve({});
        };
      });
    }
    if (url === '/overview/card-bills' && isPaid) {
      return { data: { ...openBills, bills: [{ ...openBills.bills[0], dueDate: FEB }] } };
    }
    if (!url?.endsWith('/history')) return answer(config);
    const paidBy = { paidAt: JAN, source: 'manual' };
    let payment = null;
    if (isPaid) payment = paidBy;
    let decemberPayment = null;
    if (isDecemberPaid) decemberPayment = paidBy;
    const bills = [
      { ...billOn(DEC, 'closed'), payment: decemberPayment },
      { ...billOn(JAN, 'open'), payment },
      billOn(FEB, 'projected'),
    ];
    return { data: { ...historyOf(String(params.accountId)), bills } };
  };

  const page = (searchParams: string) => (
    <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate} hasMemory>
      <QueryClientProvider client={client}>
        <SidebarProvider>
          <CardBillsPage />
        </SidebarProvider>
      </QueryClientProvider>
    </NuqsTestingAdapter>
  );
  // O nuqs escreve a URL depois de um timer.
  const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)));
  const heading = (month: string) => screen.findByRole('heading', { name: `Fatura de ${month}` });
  const tap = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como paga' }));
    await flush();
  };

  beforeEach(() => {
    isPaid = false;
    isDecemberPaid = false;
    onUrlUpdate.mockClear();
    mocks.request.mockImplementation(answerPayment);
  });

  it('does not bring back a card that was left before the answer', async () => {
    const { rerender } = render(page(`?card=${NUBANK}&due=2026-12-07`));
    expect((await heading('dezembro de 2026')).parentElement).toHaveTextContent('Crédito Nubank');
    await tap();

    // O link "Faturas" do menu: mesma tela, URL sem query.
    rerender(page(''));
    await waitFor(async () =>
      expect((await heading('janeiro de 2027')).parentElement).toHaveTextContent('Crédito Inter')
    );
    onUrlUpdate.mockClear();
    await act(async () => succeed());
    await flush();

    expect(onUrlUpdate).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /^Crédito Inter/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.queryByText('Crédito Nubank', { selector: 'h2 + p' })).not.toBeInTheDocument();
  });

  it('pins the bill in the URL at the tap and writes nothing on the answer', async () => {
    render(page(''));
    await heading('janeiro de 2027');
    await tap();

    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe(`?card=${INTER}&due=2027-01-07`);
    onUrlUpdate.mockClear();
    await act(async () => succeed());
    await flush();

    expect(onUrlUpdate).not.toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: 'Desfazer pagamento' })).toBeInTheDocument();
    expect(await heading('janeiro de 2027')).toBeInTheDocument();
  });

  it('keeps the same bill on screen when the payment fails', async () => {
    render(page(''));
    await heading('janeiro de 2027');
    await tap();
    await act(async () => fail());

    expect(await heading('janeiro de 2027')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como paga' })).toBeEnabled();
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe(`?card=${INTER}&due=2027-01-07`);
  });

  it('returns to the bill still being paid when the card is left and tapped again', async () => {
    render(page(''));
    await heading('janeiro de 2027');
    await tap();
    const cardOf = async () => (await heading('janeiro de 2027')).parentElement;

    fireEvent.click(screen.getByRole('button', { name: /^Crédito Nubank/ }));
    await waitFor(async () => expect(await cardOf()).toHaveTextContent('Crédito Nubank'));
    fireEvent.click(screen.getByRole('button', { name: /^Crédito Inter/ }));
    await waitFor(async () => expect(await cardOf()).toHaveTextContent('Crédito Inter'));
    await flush();
    await act(async () => succeed());
    await flush();

    expect(await screen.findByRole('button', { name: 'Desfazer pagamento' })).toBeInTheDocument();
    expect(await heading('janeiro de 2027')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Marcar como paga' })).not.toBeInTheDocument();
    const posts = mocks.request.mock.calls.filter(([config]) => config.method === 'POST');
    expect(posts.map(([config]) => config.data)).toEqual([{ dueDate: '2027-01-07' }]);
  });

  const press = async (name: string | RegExp) => {
    fireEvent.click(screen.getByRole('button', { name }));
    await flush();
  };
  const showCard = async (name: string, month: string) => {
    await press(new RegExp(`^${name}`));
    await waitFor(async () => expect((await heading(month)).parentElement).toHaveTextContent(name));
  };
  const showMonth = async (column: string, month: string) => {
    await press(new RegExp(`^Fatura de ${column}`));
    await waitFor(() =>
      expect(screen.getAllByRole('heading', { level: 2 })[1]).toHaveTextContent(month)
    );
  };
  const sent = (method: string) =>
    mocks.request.mock.calls.filter(([config]) => config.method === method);

  it('returns to the bill still being undone when the card is left and tapped again', async () => {
    isPaid = true;
    render(page(`?card=${INTER}&due=2027-01-07`));
    await heading('janeiro de 2027');
    await press('Desfazer pagamento');

    await showCard('Crédito Nubank', 'janeiro de 2027');
    await showCard('Crédito Inter', 'janeiro de 2027');
    await act(async () => succeedUndo());
    await flush();

    expect(await screen.findByRole('button', { name: 'Marcar como paga' })).toBeEnabled();
    expect(await heading('janeiro de 2027')).toBeInTheDocument();
    expect(sent('DELETE')).toHaveLength(1);
    expect(sent('POST')).toHaveLength(0);
  });

  it.each([
    ['the undo', 'dezembro de 2026'],
    ['the mark', 'janeiro de 2027'],
  ])('returns to the month of %s when it was the last one sent', async (last, month) => {
    isDecemberPaid = true;
    render(page(`?card=${INTER}&due=2027-01-07`));
    await heading('janeiro de 2027');
    const mark = () => press('Marcar como paga');
    const undo = async () => {
      await showMonth('dezembro', 'dezembro de 2026');
      await press('Desfazer pagamento');
    };
    if (last === 'the undo') {
      await mark();
      await undo();
    } else {
      await undo();
      await showMonth('janeiro', 'janeiro de 2027');
      await mark();
    }

    await showCard('Crédito Nubank', 'janeiro de 2027');
    await showCard('Crédito Inter', month);

    expect(sent('DELETE')).toHaveLength(1);
    expect(sent('POST')).toHaveLength(1);
  });

  it('never asks for the default card when the URL names another', async () => {
    render(page(`?card=${NUBANK}`));
    expect((await heading('janeiro de 2027')).parentElement).toHaveTextContent('Crédito Nubank');

    const asked = mocks.request.mock.calls
      .filter(([config]) => config.url?.endsWith('/history'))
      .map(([config]) => config.params.accountId);
    expect(asked).toEqual([NUBANK]);
  });
});
