import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerWith, createClient, renderPage } from './page.fixtures';
import { stubChartSize } from './money-flow-section.test-utils';
import { rememberTrail } from './money-flow-trail.memory';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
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

const ACCOUNTS_ERROR = 'Não foi possível carregar as contas.';
const BILLS_ERROR = 'Não foi possível carregar as faturas dos cartões.';
const FLOW_ERROR = 'Não foi possível carregar o caminho do dinheiro.';
const chart = () => screen.findByRole('group', { name: 'Caminho do dinheiro' });

// Falha só o endereço pedido, até alguém destravar.
const failing = (url: string) => {
  const state = { isDown: true };
  mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (config.url === url && state.isDown) throw new Error('down');
    return answerWith()(config);
  });
  return state;
};

beforeEach(() => {
  client = createClient();
  rememberTrail([]);
  stubChartSize();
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
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('AccountsPage with one block failing', () => {
  it('keeps accounts and cards when the flow fails', async () => {
    failing('/overview/money-flow');
    renderPage(client);

    expect(await screen.findByText(FLOW_ERROR)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Contas' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Cartões' })).toBeInTheDocument();
    const tile = within(screen.getByRole('list', { name: 'Contas' })).getByRole('button', {
      name: /^Principal/,
    });
    expect(tile).toBeDisabled();
  });

  it('keeps the cards usable, without amounts, when the bills fail', async () => {
    failing('/overview/card-bills');
    renderPage(client);

    expect(await screen.findByText(BILLS_ERROR)).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Cartões' });
    expect(within(list).getByRole('link', { name: /^Cartão Azul, fatura indisponível/ }));
    expect(within(list).getAllByRole('button', { name: 'Informar limite' })).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Saldos de agora' })).toHaveTextContent(
      'Faturas a pagar—'
    );
    expect(await chart()).toBeInTheDocument();
  });

  it('keeps the tiles on screen when an update fails, with the notice above', async () => {
    const state = failing('/accounts/');
    state.isDown = false;
    renderPage(client);
    await screen.findByRole('list', { name: 'Contas' });

    state.isDown = true;
    await client.refetchQueries();

    expect(await screen.findByText(ACCOUNTS_ERROR)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Contas' })).toBeInTheDocument();
  });

  it('says it could not load when offline, instead of inviting to register', async () => {
    onlineManager.setOnline(false);
    renderPage(client);

    expect(await screen.findByText(ACCOUNTS_ERROR)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cadastre uma conta' })).not.toBeInTheDocument();
  });

  it('shows placeholders while the accounts load', async () => {
    mocks.request.mockImplementation(() => new Promise(() => {}));
    renderPage(client);

    expect(screen.getAllByLabelText('Carregando contas').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Cadastre uma conta' })).not.toBeInTheDocument();
  });
});
