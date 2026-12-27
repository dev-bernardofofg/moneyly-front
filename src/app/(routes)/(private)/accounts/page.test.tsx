import type { QueryClient } from '@tanstack/react-query';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  account,
  accounts,
  answerWith,
  CARD,
  card,
  createClient,
  daily,
  DAILY,
  main,
  MAIN,
  renderPage,
} from './page.fixtures';
import { rememberTrail } from './money-flow-trail.memory';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({
    selectedPeriodId: 'period-now',
    periods: [{ id: 'period-now', isCurrent: true }],
  }),
}));
vi.mock('@/components/layout/header', () => ({ Header: () => <h1>Contas e cartões</h1> }));
vi.mock('@/components/layout/period-row', () => ({ PeriodRow: () => null }));

let client: QueryClient;

const plain = (element: HTMLElement) => element.textContent!.replaceAll('\u00a0', ' ');
const totals = async () => plain(await screen.findByRole('region', { name: 'Saldos de agora' }));
const tiles = () => screen.findByRole('list', { name: 'Contas' });
const tile = async (name: string) =>
  within(await tiles()).findByRole('button', { name: new RegExp(`^${name}`) });
const cards = () => screen.findByRole('list', { name: 'Cartões' });

beforeEach(() => {
  client = createClient();
  rememberTrail([]);
  mocks.request.mockImplementation(answerWith());
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  client.clear();
  vi.resetAllMocks();
});

describe('AccountsPage totals', () => {
  it('adds up the checking accounts, the savings with its yield and the bills owed', async () => {
    renderPage(client);

    await waitFor(async () => expect(await totals()).toContain('Faturas a pagarR$ 1.530,00'));
    expect(await totals()).toContain('Em contasR$ 2.450,00');
    expect(await totals()).toContain('GuardadoR$ 9.012,34');
    expect(await totals()).not.toContain('só as contas com saldo informado');
    const request = mocks.request.mock.calls
      .map(([config]) => config)
      .find((config) => config.url === '/overview/card-bills');
    expect(request.params).toBeUndefined();
  });

  it('says the total is only of the known balances', async () => {
    const unknown = account('99999999-9999-4999-8999-999999999999', 'Nova', {
      currentBalance: null,
    });
    mocks.request.mockImplementation(answerWith([...accounts, unknown]));
    renderPage(client);

    expect(await totals()).toContain('só as contas com saldo informado');
    expect(await totals()).toContain('Em contasR$ 2.450,00');
  });

  it('leaves out what the person does not have', async () => {
    mocks.request.mockImplementation(answerWith([main]));
    renderPage(client);

    expect(await totals()).toContain('Em contasR$ 2.500,00');
    expect(await totals()).not.toContain('Guardado');
    expect(await totals()).not.toContain('Faturas a pagar');
  });

  it('shows a negative total in the expense color', async () => {
    mocks.request.mockImplementation(answerWith([daily]));
    renderPage(client);
    const region = await screen.findByRole('region', { name: 'Saldos de agora' });

    expect(within(region).getByText(/50,00/)).toHaveClass('text-expense-strong');
  });
});

describe('AccountsPage account tiles', () => {
  it('names each account with balance and how far the data goes', async () => {
    renderPage(client);

    expect(await tile('Principal')).toHaveAccessibleName(
      /^Principal, conta corrente, Padrão, R\$\s2\.500,00, dados até 20\/12$/
    );
    expect(await tile('Reserva')).toHaveAccessibleName(
      /^Reserva, caixinha, R\$\s9\.012,34, 115% do CDI$/
    );
    const list = await tiles();
    expect(within(list).getByText('dados até 13/12')).toHaveClass('bg-warn');
    expect(within(list).getByText('dados até 20/12')).not.toHaveClass('bg-warn');
    expect(within(list).getByText(/50,00/)).toHaveClass('text-expense-strong');
    expect(within(list).queryByRole('button', { name: /^Cartão/ })).not.toBeInTheDocument();
  });

  it('tells the late data without depending on the color', async () => {
    renderPage(client);

    expect(await tile('Diária')).toHaveAccessibleName(/, dados até 13\/12, em atraso$/);
    expect(await tile('Principal')).not.toHaveAccessibleName(/em atraso/);
    const list = await tiles();
    expect(within(list).getByText('dados até 13/12').querySelector('svg')).toBeInTheDocument();
    expect(within(list).getByText('dados até 20/12').querySelector('svg')).not.toBeInTheDocument();
  });

  it('opens the account in the chart and marks its tile', async () => {
    renderPage(client);
    await waitFor(async () => expect(await tile('Diária')).toBeEnabled());
    expect(await tile('Diária')).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(await tile('Diária'));

    await waitFor(async () => expect(await tile('Diária')).toHaveAttribute('aria-pressed', 'true'));
    expect(await tile('Principal')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('navigation', { name: 'Caminho até aqui' })).toHaveTextContent(
      'Diária'
    );
  });

  it('asks for the balance of the account that has none', async () => {
    mocks.request.mockImplementation(
      answerWith([account(MAIN, 'Principal', { currentBalance: null })])
    );
    renderPage(client);

    const ask = await screen.findByRole('button', { name: 'Informar saldo, Principal' });
    expect(ask).toHaveTextContent(/^Informar saldo$/);
    expect((await tile('Principal')).contains(ask)).toBe(false);
    fireEvent.click(ask);

    expect(await screen.findByRole('dialog', { name: 'Editar conta' })).toHaveTextContent(
      'Principal'
    );
  });

  it('offers to edit any account and to remove all but the default one', async () => {
    renderPage(client);
    const list = await tiles();

    expect(within(list).getByRole('button', { name: 'Editar Principal' })).toBeInTheDocument();
    expect(
      within(list).queryByRole('button', { name: 'Remover Principal' })
    ).not.toBeInTheDocument();
    expect(within(list).getByRole('button', { name: 'Remover Diária' })).toBeInTheDocument();
    expect(within(list).getAllByRole('button', { name: 'Mais ações' })).toHaveLength(3);
  });

  it('refreshes the flow and the bills after removing an account', async () => {
    renderPage(client);
    const spy = vi.spyOn(client, 'invalidateQueries');
    fireEvent.click(within(await tiles()).getByRole('button', { name: 'Remover Diária' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

    await waitFor(() =>
      expect(
        mocks.request.mock.calls.map(([config]) => [config.method, config.url])
      ).toContainEqual(['DELETE', `/accounts/${DAILY}`])
    );
    await waitFor(() => {
      const keys = spy.mock.calls.map(([filters]) => filters?.queryKey?.[0]);
      expect(keys).toContainEqual('/overview/money-flow');
      expect(keys).toContainEqual('/overview/card-bills');
    });
  });
});

describe('AccountsPage card tiles', () => {
  it('leads to the bills of the card, with the used limit and its days', async () => {
    renderPage(client);
    const list = await cards();

    const link = await within(list).findByRole('link', { name: /^Cartão Azul.*25% do limite/ });
    expect(link).toHaveAccessibleName(
      /^Cartão Azul, R\$\s1\.230,00, 25% do limite, fecha dia 28 · vence dia 7$/
    );
    expect(link).toHaveAttribute('href', `/card-bills?card=${CARD}`);
  });

  it('asks for the limit instead of the gauge', async () => {
    renderPage(client);
    const list = await cards();

    const ask = within(list).getByRole('button', { name: 'Informar limite, Cartão Verde' });
    expect(ask).toHaveTextContent(/^Informar limite$/);
    expect(ask.closest('li')).toHaveTextContent('Cartão Verde');
    expect(within(list).getAllByRole('button', { name: /^Informar limite/ })).toHaveLength(1);
    fireEvent.click(ask);

    expect(await screen.findByRole('dialog', { name: 'Editar conta' })).toHaveTextContent(
      'Cartão Verde'
    );
  });

  it('keeps the actions outside the link', async () => {
    renderPage(client);
    const list = await cards();

    const remove = within(list).getByRole('button', { name: `Remover ${card.name}` });
    expect(remove.closest('a')).toBeNull();
  });
});

describe('AccountsPage without accounts', () => {
  it('invites to register one, and shows nothing else', async () => {
    mocks.request.mockImplementation(answerWith([]));
    renderPage(client);

    fireEvent.click(await screen.findByRole('button', { name: 'Cadastre uma conta' }));

    expect(await screen.findByRole('dialog')).toHaveTextContent('Nova conta ou cartão');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Saldos de agora' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Carregando o caminho do dinheiro')).not.toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
