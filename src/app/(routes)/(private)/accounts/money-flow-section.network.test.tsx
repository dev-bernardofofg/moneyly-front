import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  accounts,
  answer,
  DAILY,
  flow,
  HOME,
  MAIN,
  NOW_PERIOD,
  OLD_PERIOD,
  transfers,
} from './money-flow-section.fixtures';
import {
  click,
  createClient,
  inPanel,
  named,
  panel,
  realTree,
  renderBlock,
  stubChartSize,
} from './money-flow-section.test-utils';
import { rememberTrail } from './money-flow-trail.memory';
import { getGetOverviewMoneyFlowQueryKey } from '@/api/generated/hooks/overview/overview';

const mocks = vi.hoisted(() => ({ request: vi.fn(), periodId: null as string | null }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({
    selectedPeriodId: mocks.periodId,
    periods: [
      { id: 'period-now', isCurrent: true },
      { id: 'period-old', isCurrent: false },
    ],
  }),
}));

let client: QueryClient;

const FLOW_ERROR = 'Não foi possível carregar o caminho do dinheiro.';
const EMPTY = 'Nada por aqui neste período.';
const chart = () => screen.findByRole('group', { name: 'Caminho do dinheiro' });
const link = async (text: string) => within(await chart()).findByRole('button', named(text));
const requestsTo = (url: string) =>
  mocks.request.mock.calls
    .map(([config]) => config as AxiosRequestConfig)
    .filter((config) => config.url === url);

// O hook do período é falso: trocar pede uma nova renderização.
const changePeriod = (view: ReturnType<typeof renderBlock>, periodId: string) => {
  mocks.periodId = periodId;
  view.rerender(realTree(client));
};

const empty = { ...flow, income: [], expenses: [], transfers: [], billPayments: [] };
const answerFlow = (data: unknown) =>
  mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
    if (config.url === '/overview/money-flow') return { data };
    return answer(config);
  });

beforeEach(() => {
  client = createClient();
  mocks.periodId = NOW_PERIOD;
  rememberTrail([]);
  stubChartSize();
  mocks.request.mockImplementation(answer);
});

afterEach(() => {
  cleanup();
  client.clear();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('money flow with a failing network', () => {
  it('offers to try again when the flow fails', async () => {
    let fail = true;
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/overview/money-flow' && fail) throw new Error('falhou');
      return answer(config);
    });
    renderBlock(client);

    expect(await screen.findByText(FLOW_ERROR)).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).toBeNull();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await chart()).toBeInTheDocument();
    expect(screen.queryByText(FLOW_ERROR)).toBeNull();
  });

  it('says it could not load when offline', async () => {
    onlineManager.setOnline(false);
    renderBlock(client);

    expect(await screen.findByText(FLOW_ERROR)).toBeInTheDocument();
  });

  it('keeps the chart on screen when an update fails, with the warning above', async () => {
    renderBlock(client);
    await chart();
    mocks.request.mockRejectedValue(new Error('falhou'));

    await act(() => client.invalidateQueries({ queryKey: getGetOverviewMoneyFlowQueryKey() }));

    expect(await screen.findByText(FLOW_ERROR)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Caminho do dinheiro' })).toBeInTheDocument();
  });

  it('dims the previous period until the new one arrives', async () => {
    const view = renderBlock(client);
    await chart();
    mocks.request.mockImplementation(() => new Promise(() => {}));

    changePeriod(view, OLD_PERIOD);

    const group = screen.getByRole('group', { name: 'Caminho do dinheiro' });
    expect(group.closest('[inert]')).not.toBeNull();
    expect(group.closest('[aria-busy="true"]')).not.toBeNull();
    expect(panel().closest('[inert]')).not.toBeNull();
  });

  it('does not ask for the flow before the period is known', async () => {
    mocks.periodId = null;
    renderBlock(client);
    await waitFor(() => expect(requestsTo('/accounts/')).toHaveLength(1));
    await act(async () => {});

    expect(requestsTo('/overview/money-flow')).toHaveLength(0);
    expect(screen.getByLabelText('Carregando o caminho do dinheiro')).toBeInTheDocument();
  });

  it('drops a selected path that the new period does not have, keeping the level', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      if (config.params.periodId === NOW_PERIOD) return { data: flow };
      return { data: { ...flow, periodId: OLD_PERIOD, transfers: [] } };
    });
    const view = renderBlock(client, MAIN);
    const path = await link('Principal para Diária, R$ 1.000,00');
    fireEvent.click(path);
    await inPanel().findByRole('heading', { name: 'Principal → Diária' });

    changePeriod(view, OLD_PERIOD);

    expect(await inPanel().findByRole('heading', { name: 'Principal' })).toBeInTheDocument();
    changePeriod(view, NOW_PERIOD);
    expect(await link('Principal para Diária, R$ 1.000,00')).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('removes the selected transfer, reloads the chart and returns to the summary', async () => {
    let removed = false;
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.method === 'DELETE') {
        removed = true;
        // A rede demora mais que o diálogo para fechar e devolver o foco.
        await new Promise((resolve) => setTimeout(resolve, 20));
        return { data: null };
      }
      if (removed && config.url === '/overview/money-flow') {
        const left = flow.transfers.filter((item) => item.toAccountId !== DAILY);
        return { data: { ...flow, transfers: left } };
      }
      if (config.url === '/transfers/') return { data: [transfers[3]] };
      return answer(config);
    });
    renderBlock(client, MAIN);
    fireEvent.click(await link('Principal para Diária, R$ 1.000,00'));
    fireEvent.click(await inPanel().findByRole('button', { name: 'Remover transferência' }));
    const dialog = screen.getByRole('dialog', { name: 'Remover transferência' });
    expect(dialog).toHaveTextContent('Os saldos das duas contas voltam ao que eram antes dela.');

    await click('Confirmar');

    expect(await inPanel().findByRole('heading', { name: 'Principal' })).toBeInTheDocument();
    expect(requestsTo('/transfers/t4')).toHaveLength(1);
    await waitFor(() => expect(requestsTo('/overview/money-flow')).toHaveLength(2));
    await waitFor(() => expect(panel()).toHaveFocus());
  });

  it('drops the hint of a touch when the period changes', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      if (config.params.periodId === NOW_PERIOD) return { data: flow };
      return { data: { ...flow, periodId: OLD_PERIOD } };
    });
    const view = renderBlock(client);
    await chart();
    const ribbon = () =>
      document.querySelector(`[data-flow-link="account:${MAIN}>account:${DAILY}"]`)!;
    const hint = () => screen.queryByText(/^Principal → Diária, .*do que saiu de Principal$/);
    const touch = () => {
      fireEvent.pointerEnter(ribbon(), { pointerType: 'touch' });
      fireEvent.click(ribbon());
      fireEvent.pointerLeave(ribbon(), { pointerType: 'touch' });
    };
    touch();
    expect(hint()).toBeInTheDocument();

    changePeriod(view, OLD_PERIOD);
    await waitFor(() => expect(hint()).toBeNull());
    changePeriod(view, NOW_PERIOD);
    await chart();

    expect(hint()).toBeNull();
  });

  it('drops the hint with "fechar"', async () => {
    renderBlock(client);
    fireEvent.pointerEnter(
      (await chart()).querySelector(`[data-flow-link="account:${MAIN}>account:${DAILY}"]`)!,
      { pointerType: 'touch' }
    );
    fireEvent.click(await link('Principal para Diária, R$ 975,00'));
    await click('fechar');

    expect(screen.queryByText(/^Principal → Diária, .*do que saiu de Principal$/)).toBeNull();
  });

  // O anúncio do painel repete a frase: a dica é o parágrafo sem aria-live.
  const hintOfPath = () =>
    screen.queryByText(/^Principal → .*(saiu|gastos) de Principal$/, {
      selector: 'p:not([aria-live])',
    });
  const ribbonOf = (id: string) => document.querySelector(`[data-flow-link="${id}"]`)!;
  const touchRibbon = (id: string) => {
    fireEvent.pointerEnter(ribbonOf(id), { pointerType: 'touch' });
    fireEvent.click(ribbonOf(id));
    fireEvent.pointerLeave(ribbonOf(id), { pointerType: 'touch' });
  };

  it('keeps the hint when the path is deselected on itself', async () => {
    renderBlock(client);
    await chart();
    const id = `account:${MAIN}>account:${DAILY}`;

    touchRibbon(id);
    touchRibbon(id);
    expect(hintOfPath()).toBeInTheDocument();

    const control = await link('Principal para Diária, R$ 975,00');
    act(() => control.focus());
    fireEvent.keyDown(control, { key: 'Enter' });
    fireEvent.keyDown(control, { key: 'Enter' });
    expect(control).toHaveAttribute('aria-pressed', 'false');
    expect(hintOfPath()).toBeInTheDocument();
  });

  it('drops the hint with Esc', async () => {
    renderBlock(client);
    await chart();
    const control = await link('Principal para Diária, R$ 975,00');
    act(() => control.focus());
    fireEvent.click(control);

    fireEvent.keyDown(control, { key: 'Escape' });

    expect(hintOfPath()).toBeNull();
  });

  it('drops the hint of a path when a category is selected', async () => {
    renderBlock(client, 'expenses');
    await chart();
    touchRibbon(`account:${MAIN}>out:${HOME}`);
    expect(hintOfPath()).toBeInTheDocument();

    fireEvent.click(await link('Mercado, R$ 1.098,75'));

    expect(hintOfPath()).toBeNull();
  });

  it('drops the hint of a path when another one is chosen in the panel', async () => {
    renderBlock(client);
    await chart();
    const id = `account:${MAIN}>account:${DAILY}`;
    touchRibbon(id);
    touchRibbon(id);
    expect(hintOfPath()).toBeInTheDocument();

    await click('Diária → Gastos R$ 998,75');

    expect(await inPanel().findByRole('heading', { name: 'Diária → Gastos' })).toBeInTheDocument();
    expect(hintOfPath()).toBeNull();
  });

  it('leaves the focus where the person put it while removing', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.method !== 'DELETE') return answer(config);
      await new Promise((resolve) => setTimeout(resolve, 100));
      return { data: null };
    });
    renderBlock(client);
    await click('4 transferências no período');
    const rows = await inPanel().findByRole('list', { name: 'Transferências' });
    fireEvent.click(within(rows).getAllByRole('button', { name: 'Remover transferência' })[0]);
    await click('Confirmar');
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    const tile = screen.getByRole('button', { name: 'bloco Diária' });
    tile.focus();

    await waitFor(() => expect(requestsTo('/overview/money-flow')).toHaveLength(2));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(tile).toHaveFocus();
  });

  it('says there is nothing in the period', async () => {
    answerFlow(empty);
    renderBlock(client);

    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Fazer check-in' })).toBeNull();
    expect(panel()).toHaveTextContent('Entrou nas contasR$ 0,00');
  });

  it('says until when the data goes when the statement is late on the open period', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/overview/money-flow') return { data: empty };
      if (config.url !== '/accounts/') return answer(config);
      const late = {
        ...accounts[0],
        freshness: 'stale',
        dataThrough: '2026-12-13T15:00:00.000Z',
      };
      return { data: [late, ...accounts.slice(1)] };
    });
    renderBlock(client);

    expect(await screen.findByText('Os dados vão até 13/12.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fazer check-in' })).toHaveAttribute(
      'href',
      '/check-in'
    );
  });

  it('tries the entries of a category again', async () => {
    let fail = true;
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/transactions/' && fail) throw new Error('falhou');
      return answer(config);
    });
    renderBlock(client, 'expenses');
    fireEvent.click(await link('Principal para Casa, R$ 320,00'));

    expect(
      await inPanel().findByText('Não foi possível carregar os lançamentos.')
    ).toBeInTheDocument();
    fail = false;
    fireEvent.click(inPanel().getByRole('button', { name: 'Tentar de novo' }));

    expect(await inPanel().findByRole('list', { name: 'Lançamentos' })).toBeInTheDocument();
  });

  it('tries the list of transfers again', async () => {
    let fail = true;
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/transfers/' && fail) throw new Error('falhou');
      return answer(config);
    });
    renderBlock(client);
    await click('4 transferências no período');

    expect(
      await inPanel().findByText('Não foi possível carregar as transferências.')
    ).toBeInTheDocument();
    fail = false;
    fireEvent.click(inPanel().getByRole('button', { name: 'Tentar de novo' }));

    expect(await inPanel().findByRole('list', { name: 'Transferências' })).toBeInTheDocument();
  });

  it('counts the transfers from the flow, without asking for the list', async () => {
    renderBlock(client);
    await chart();
    await act(async () => {});

    expect(
      inPanel().getByRole('button', { name: '4 transferências no período' })
    ).toBeInTheDocument();
    expect(requestsTo('/transfers/')).toHaveLength(0);
  });
});
