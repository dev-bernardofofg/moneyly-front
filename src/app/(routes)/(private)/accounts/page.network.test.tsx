import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerWith, createClient, DAILY, pageTree, renderPage } from './page.fixtures';
import { stubChartSize } from './money-flow-section.test-utils';
import { nodeIdOfParam } from './money-flow-panel.helpers';
import { rememberTrail } from './money-flow-trail.memory';

const mocks = vi.hoisted(() => ({ request: vi.fn(), periodId: 'period-now' }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({
    selectedPeriodId: mocks.periodId,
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
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
  mocks.periodId = 'period-now';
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

  it('keeps the chart when the accounts fail, and tries again', async () => {
    const state = failing('/accounts/');
    renderPage(client);

    expect(await screen.findByText(ACCOUNTS_ERROR)).toBeInTheDocument();
    expect(await chart()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cadastre uma conta' })).not.toBeInTheDocument();

    state.isDown = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('list', { name: 'Contas' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(ACCOUNTS_ERROR)).not.toBeInTheDocument());
  });

  it('still says what is owed in bills when the accounts fail', async () => {
    failing('/accounts/');
    renderPage(client);

    const totals = await screen.findByRole('region', { name: 'Saldos de agora' });
    await waitFor(() =>
      expect(totals.textContent?.replaceAll('\u00a0', ' ')).toContain('Faturas a pagarR$ 1.530,00')
    );
  });

  it('waits for the accounts to say what is owed, so nothing jumps', async () => {
    let arrive = () => {};
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/accounts/') await new Promise<void>((resolve) => (arrive = resolve));
      return answerWith()(config);
    });
    renderPage(client);
    await waitFor(() => expect(client.getQueryData(['/overview/card-bills'])).toBeDefined());
    await act(async () => {});

    expect(screen.queryByText('Faturas a pagar')).not.toBeInTheDocument();

    await act(async () => arrive());
    expect(await screen.findByText('Faturas a pagar')).toBeInTheDocument();
  });

  it('asks a bounded number of times for the accounts that fail, and keeps the chart', async () => {
    const state = failing('/accounts/');
    renderPage(client);
    const shown = await chart();
    const asked = () =>
      mocks.request.mock.calls.filter(([config]) => config.url === '/accounts/').length;
    let skeletons = 0;
    const watch = new MutationObserver(() => {
      if (screen.queryByLabelText('Carregando o caminho do dinheiro')) skeletons += 1;
    });
    watch.observe(document.body, { childList: true, subtree: true });

    await wait(150);
    const settled = asked();
    await wait(200);
    watch.disconnect();

    expect(asked()).toBe(settled);
    expect(settled).toBeLessThanOrEqual(3);
    expect(skeletons).toBe(0);
    expect(await chart()).toBe(shown);

    state.isDown = false;
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('list', { name: 'Contas' })).toBeInTheDocument();
  });

  it('asks no more for the accounts that fail while the level and the path change', async () => {
    failing('/accounts/');
    renderPage(client);
    await chart();
    await screen.findByText(ACCOUNTS_ERROR);
    await wait(150);
    const asked = () =>
      mocks.request.mock.calls.filter(([config]) => config.url === '/accounts/').length;
    const before = asked();
    let gone = 0;
    const watch = new MutationObserver(() => {
      if (!screen.queryByText(ACCOUNTS_ERROR)) gone += 1;
    });
    watch.observe(document.body, { childList: true, subtree: true });
    const panel = () => within(screen.getByRole('complementary', { name: 'Detalhes do caminho' }));
    const firstPath = async () => {
      const list = await panel().findByRole('list', { name: 'Maiores caminhos' });
      return within(list).getAllByRole('button')[0];
    };

    fireEvent.click(await firstPath());
    fireEvent.click(await panel().findByRole('button', { name: 'fechar' }));
    await firstPath();
    fireEvent.click(document.querySelector(`[data-flow-node="${nodeIdOfParam(DAILY)}"]`)!);
    await panel().findByRole('heading', { name: 'Diária' });
    fireEvent.click(await firstPath());
    fireEvent.click(await panel().findByRole('button', { name: 'fechar' }));
    await firstPath();
    await wait(100);
    watch.disconnect();

    expect(asked()).toBe(before);
    expect(gone).toBe(0);
  });

  it('opens from the link an account the flow knows, with the accounts failing', async () => {
    failing('/accounts/');
    renderPage(client, `?flow=${DAILY}`);

    const trail = await screen.findByRole('navigation', { name: 'Caminho até aqui' });
    await waitFor(() => expect(trail).toHaveTextContent('Diária'));
  });

  it('falls back to everything for an unknown account, without rewriting the link', async () => {
    failing('/accounts/');
    const onUrlUpdate = vi.fn();
    renderPage(client, '?flow=99999999-9999-4999-8999-999999999999', onUrlUpdate);

    expect(await chart()).toBeInTheDocument();
    await wait(150);

    expect(screen.queryByRole('button', { name: 'Voltar' })).not.toBeInTheDocument();
    expect(onUrlUpdate).not.toHaveBeenCalled();
  });

  it('takes no tap on a tile while another period is loading', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.params?.periodId === 'period-old') return new Promise(() => {});
      return answerWith()(config);
    });
    const view = renderPage(client);
    const tile = async () =>
      within(await screen.findByRole('list', { name: 'Contas' })).getByRole('button', {
        name: /^Principal/,
      });
    await waitFor(async () => expect(await tile()).toBeEnabled());

    mocks.periodId = 'period-old';
    view.rerender(pageTree(client));

    await waitFor(async () => expect(await tile()).toBeDisabled());
  });

  it('keeps the cards usable, without amounts, when the bills fail', async () => {
    failing('/overview/card-bills');
    renderPage(client);

    expect(await screen.findByText(BILLS_ERROR)).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Cartões' });
    expect(
      within(list).getByRole('link', { name: /^Cartão Azul, fatura indisponível/ })
    ).toBeInTheDocument();
    expect(within(list).getAllByRole('button', { name: /^Informar limite/ })).toHaveLength(1);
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
