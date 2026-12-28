import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { useInsertionEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../accounts/money-flow-section.test-utils';
import {
  answerWith,
  candidate,
  createClient,
  EXTRAS,
  FOOD,
  MONTH_NAMES,
  pageTree,
  renderPage,
  TRANSPORT,
  UNKNOWN,
} from './page.fixtures';
import type { IWipedProps } from '@/types/routes-insights.type';

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  setPeriod: vi.fn(),
  periodId: 'p11',
  listed: ['p7', 'p8', 'p9', 'p10', 'p11'],
}));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({
    selectedPeriodId: mocks.periodId,
    setSelectedPeriodId: mocks.setPeriod,
    periods: mocks.listed.map((id) => ({ id, isCurrent: id === 'p11' })),
  }),
}));
vi.mock('@/components/layout/header', () => ({ Header: () => <h1>Gastos</h1> }));
vi.mock('@/components/layout/period-row', () => ({ PeriodRow: () => null }));

let client: QueryClient;
let width = 1280;

const INSIGHTS_ERROR = 'Não foi possível carregar os gastos.';
const SUBSCRIPTIONS_ERROR = 'Não foi possível carregar as possíveis assinaturas.';

const chart = () => screen.findByRole('group', { name: 'Gastos por categoria em cada período' });
const panel = () => screen.getByRole('complementary', { name: 'Detalhes dos gastos' });
const inPanel = () => within(panel());
const panelTitle = (name: string) => inPanel().findByRole('heading', { level: 2, name });
const summary = () => panelTitle('O que mais mudou');
const address = () => `${window.location.pathname}${window.location.search}`;
const at = (categoryId: string) => `/insights?category=${categoryId}`;
const legend = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, .+, R\\$`) });
const row = (name: string) => inPanel().getByRole('button', { name: new RegExp(`^${name}`) });
const columns = () =>
  screen
    .getAllByRole('button', { name: /^(julho|agosto|setembro|outubro|novembro), / })
    .map((button) => button.getAttribute('aria-label')!.split(',')[0]);
const period = (month: number) =>
  screen.getByRole('button', { name: new RegExp(`^${MONTH_NAMES[month]}, `) });
const escape = () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
const press = (element: HTMLElement) => {
  element.focus();
  fireEvent.click(element);
};

// A entrada antes de Gastos é outra tela: chegar nela é ter saído.
const enter = async (path = '/insights') => {
  window.history.pushState(null, '', '/dashboard');
  window.history.pushState(null, '', path);
  const view = renderPage(client);
  await chart();
  return view;
};
const settled = (expected: string) => waitFor(() => expect(address()).toBe(expected));
const browserBack = async (expected: string) => {
  act(() => window.history.back());
  await settled(expected);
};

const screenWidth = (value: number) => {
  width = value;
  window.innerWidth = value;
};

const Wiped = ({ queries }: IWipedProps) => {
  useInsertionEffect(() => window.history.replaceState(null, '', window.location.href), []);
  return pageTree(queries);
};

beforeEach(() => {
  client = createClient();
  mocks.periodId = 'p11';
  mocks.listed = ['p7', 'p8', 'p9', 'p10', 'p11'];
  mocks.setPeriod.mockImplementation((id: string) => {
    mocks.periodId = id;
  });
  mocks.request.mockImplementation(answerWith());
  stubChartSize();
  screenWidth(1280);
  window.matchMedia = vi.fn((query: string) => {
    const min = /min-width: (\d+)px/.exec(query);
    const max = /max-width: (\d+)px/.exec(query);
    let matches = Boolean(min || max);
    if (min && width < Number(min[1])) matches = false;
    if (max && width > Number(max[1])) matches = false;
    return {
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    } as unknown as MediaQueryList;
  });
});

afterEach(() => {
  cleanup();
  client.clear();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe('InsightsPage', () => {
  it('shows totals, river, summary and no forecast block', async () => {
    await enter();

    expect(await summary()).toBeInTheDocument();
    expect(screen.getByText('Gastou')).toBeInTheDocument();
    expect(screen.getByText('Ver em tabela')).toBeInTheDocument();
    expect(screen.queryByText('Quanto ainda posso gastar')).not.toBeInTheDocument();
    expect(mocks.request.mock.calls.map(([config]) => config.url)).not.toContain(
      '/overview/forecast'
    );
    const titles = screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent);
    expect(titles).toEqual(['Números do período', 'Categorias por período', 'O que mais mudou']);
  });

  it('says there is no spending', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      const reply = await answerWith()(config);
      if (config.url !== '/overview/insights') return reply;
      const data = reply.data as FinancialInsights;
      return {
        data: {
          ...data,
          categories: [],
          history: data.history.map((item) => ({ ...item, categories: [] })),
        },
      };
    });
    await enter();

    expect(await inPanel().findByText('Nenhum gasto neste período')).toBeInTheDocument();
  });

  it('shows only "Tentar de novo" when there is nothing to show', async () => {
    let isDown = true;
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/overview/insights' && isDown) throw new Error('down');
      return answerWith()(config);
    });
    renderPage(client);

    expect(await screen.findByText(INSIGHTS_ERROR)).toBeInTheDocument();
    expect(screen.queryByText('Gastou')).not.toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

    isDown = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await chart()).toBeInTheDocument();
  });

  it('keeps the chart under the notice when the refresh fails', async () => {
    await enter();
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/overview/insights') throw new Error('down');
      return answerWith()(config);
    });
    await act(() => client.invalidateQueries());

    expect(await screen.findByText(INSIGHTS_ERROR)).toBeInTheDocument();
    expect(await chart()).toBeInTheDocument();
  });

  it('keeps the previous period busy while the next loads, and under the notice if it fails', async () => {
    const view = await enter();
    let fail = () => {};
    mocks.request.mockImplementation((config: AxiosRequestConfig) => {
      if (config.url !== '/overview/insights') return answerWith()(config);
      return new Promise((_, reject) => {
        fail = () => reject(new Error('down'));
      });
    });

    fireEvent.click(period(10));
    view.rerender(pageTree(client));

    const busy = () => screen.getByRole('complementary').closest('[aria-busy]')!;
    expect(busy()).toHaveAttribute('aria-busy', 'true');
    expect(period(11)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(period(10));
    expect(columns()).toEqual(['setembro', 'outubro', 'novembro']);

    await act(async () => fail());

    expect(await screen.findByText(INSIGHTS_ERROR)).toBeInTheDocument();
    expect(period(11)).toHaveAttribute('aria-pressed', 'true');
    expect(busy()).toHaveAttribute('aria-busy', 'false');
  });

  it('keeps the category open when a period is tapped', async () => {
    const view = await enter(at(FOOD));

    fireEvent.click(period(10));
    expect(mocks.setPeriod).toHaveBeenCalledWith('p10');
    view.rerender(pageTree(client));

    await waitFor(() => expect(period(10)).toHaveAttribute('aria-pressed', 'true'));
    expect(address()).toBe(at(FOOD));
    expect(await panelTitle('Alimentação')).toBeInTheDocument();
  });

  it('ignores a period the selector does not list', async () => {
    mocks.listed = ['p10', 'p11'];
    await enter();

    expect(period(9)).toHaveAttribute('aria-disabled', 'true');
    expect(period(10)).not.toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(period(9));
    expect(mocks.setPeriod).not.toHaveBeenCalled();
  });
});

describe('InsightsPage on a phone', () => {
  it('has three columns below 640 px and all of them from there on', async () => {
    mocks.request.mockImplementation(answerWith([7, 8, 9, 10, 11]));
    screenWidth(639);
    await enter();
    expect(columns()).toEqual(['setembro', 'outubro', 'novembro']);

    cleanup();
    client.clear();
    screenWidth(640);
    await enter();
    expect(columns()).toHaveLength(5);
  });

  it.each([
    [[8, 9, 10, 11], 'p8', ['agosto', 'setembro', 'outubro']],
    [[7, 8, 9, 10, 11], 'p7', ['julho', 'agosto', 'setembro']],
  ])('does not move the columns on a tap, with periods %j', async (months, older, expected) => {
    mocks.request.mockImplementation(answerWith(months));
    screenWidth(360);
    mocks.periodId = older;
    const view = await enter();
    expect(columns()).toEqual(expected);

    // O último da janela: sem guardar o primeiro, a regra padrão pularia para os últimos.
    const tapped = Number(older.slice(1)) + 2;
    fireEvent.click(period(tapped));
    view.rerender(pageTree(client));

    await waitFor(() => expect(period(tapped)).toHaveAttribute('aria-pressed', 'true'));
    expect(columns()).toEqual(expected);
  });

  it('brings the panel into view on a tap in the chart, not on landing', async () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    screenWidth(360);
    await enter(at(TRANSPORT));
    expect(scroll).not.toHaveBeenCalled();

    fireEvent.click(legend('Alimentação'));
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' });
  });

  it('does not scroll with the panel beside the chart', async () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    await enter();

    fireEvent.click(legend('Alimentação'));
    expect(scroll).not.toHaveBeenCalled();
  });
});

describe('InsightsPage open category that folds into "Demais"', () => {
  // Transporte é grande só nos meses pedidos; nos outros, a menor de oito.
  const bigIn = (big: number[]) => async (config: AxiosRequestConfig) => {
    const reply = await answerWith([7, 8, 9, 10, 11])(config);
    if (config.url !== '/overview/insights') return reply;
    const data = reply.data as FinancialInsights;
    const history = data.history.map((item) => {
      let amount = 100;
      if (big.includes(Number(item.periodId.slice(1)))) amount = 900000;
      const categories = item.categories.map((category) => {
        if (category.categoryId !== TRANSPORT) return category;
        return { ...category, amount };
      });
      return { ...item, categories };
    });
    return { data: { ...data, history } };
  };

  const isFolded = async () => {
    await waitFor(() => expect(legend('Demais')).toHaveAttribute('aria-pressed', 'true'));
    expect(screen.queryByRole('button', { name: /^Transporte, .+, R\$/ })).not.toBeInTheDocument();
    expect(await panelTitle('Transporte')).toBeInTheDocument();
    expect(address()).toBe(at(TRANSPORT));
  };
  const isOwn = async () => {
    await waitFor(() => expect(legend('Transporte')).toHaveAttribute('aria-pressed', 'true'));
    expect(await panelTitle('Transporte')).toBeInTheDocument();
  };

  it('when the period changes', async () => {
    mocks.request.mockImplementation(bigIn([10, 11]));
    screenWidth(360);
    const view = await enter(at(TRANSPORT));
    await isOwn();

    mocks.periodId = 'p7';
    view.rerender(pageTree(client));

    await isFolded();
  });

  it('when the width goes from six columns to three', async () => {
    mocks.request.mockImplementation(bigIn([7, 8]));
    const listeners = new Set<() => void>();
    const match = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({
        ...match(query),
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      }) as unknown as MediaQueryList;
    await enter(at(TRANSPORT));
    await isOwn();

    screenWidth(360);
    act(() => listeners.forEach((listener) => listener()));

    await isFolded();
  });
});

describe('InsightsPage category in the address', () => {
  it('opens the category of the address', async () => {
    await enter(at(FOOD));

    expect(await panelTitle('Alimentação')).toBeInTheDocument();
    expect(legend('Alimentação')).toHaveAttribute('aria-pressed', 'true');
  });

  it.each([UNKNOWN, 'lixo'])('shows the summary for %s, lighting nothing', async (value) => {
    await enter(at(value));

    expect(await summary()).toBeInTheDocument();
    expect(document.querySelector('[data-state="dimmed"]')).toBeNull();
  });

  it('pushes one entry on open, and back closes it', async () => {
    await enter();
    const before = window.history.length;

    fireEvent.click(legend('Alimentação'));
    expect(address()).toBe(at(FOOD));
    expect(window.history.length).toBe(before + 1);
    expect(await panelTitle('Alimentação')).toBeInTheDocument();

    await browserBack('/insights');
    expect(await summary()).toBeInTheDocument();
  });

  it('replaces the entry when another category is chosen', async () => {
    await enter();
    fireEvent.click(legend('Alimentação'));
    const before = window.history.length;

    fireEvent.click(legend('Transporte'));
    expect(address()).toBe(at(TRANSPORT));
    fireEvent.click(legend('Demais'));
    expect(address()).toBe(at('others'));
    await panelTitle('Demais');
    fireEvent.click(row('Extra 5'));
    expect(address()).toBe(at(EXTRAS[4]));
    expect(window.history.length).toBe(before);

    await browserBack('/insights');
  });

  it.each([
    [
      'Voltar',
      async () => fireEvent.click(await inPanel().findByRole('button', { name: 'Voltar' })),
    ],
    ['Esc', async () => escape()],
    ['a tap on the lit one', async () => fireEvent.click(legend('Alimentação'))],
  ])('leaves no dead entry after %s', async (_, close) => {
    await enter();
    press(legend('Alimentação'));
    await panelTitle('Alimentação');

    await close();

    await settled('/insights');
    await summary();
    await browserBack('/dashboard');
  });

  it('closes a category it landed on without leaving the page', async () => {
    await enter(at(FOOD));
    const before = window.history.length;

    fireEvent.click(await inPanel().findByRole('button', { name: 'Voltar' }));

    await settled('/insights');
    expect(window.history.length).toBe(before);
    await browserBack('/dashboard');
  });

  it('survives a quick open and close', async () => {
    await enter();
    const goBack = vi.spyOn(window.history, 'back');

    fireEvent.click(legend('Alimentação'));
    fireEvent.click(legend('Alimentação'));
    // Antes de o navegador voltar, outro toque não conta.
    fireEvent.click(legend('Alimentação'));

    expect(goBack).toHaveBeenCalledTimes(1);
    await settled('/insights');
    await summary();
    fireEvent.click(legend('Transporte'));
    expect(address()).toBe(at(TRANSPORT));
    await browserBack('/insights');
    await browserBack('/dashboard');
  });

  it('keeps the pushed entry known after the router wipes its state', async () => {
    await enter();
    fireEvent.click(legend('Alimentação'));
    await panelTitle('Alimentação');
    cleanup();
    // Como o Next faz numa tela fora do cache: apaga o estado depois do primeiro render.
    render(<Wiped queries={client} />);
    await chart();
    expect(window.history.state).not.toBeNull();

    fireEvent.click(legend('Alimentação'));
    await settled('/insights');
    await browserBack('/dashboard');
  });

  it('gives the focus back to the legend on Esc', async () => {
    await enter();
    press(legend('Alimentação'));
    const back = await inPanel().findByRole('button', { name: 'Voltar' });
    await waitFor(() => expect(back).toHaveFocus());

    escape();

    await waitFor(() => expect(legend('Alimentação')).toHaveFocus());
  });

  it.each([
    ['brings the legend into view with the keyboard', true, 1],
    ['does not move the page with a tap', false, 0],
  ])('%s when it gets the focus back', async (_, keyboard, times) => {
    await enter();
    const origin = legend('Alimentação');
    press(origin);
    const back = await inPanel().findByRole('button', { name: 'Voltar' });
    await waitFor(() => expect(back).toHaveFocus());
    const scroll = vi.fn();
    origin.scrollIntoView = scroll;
    const matches = origin.matches.bind(origin);
    origin.matches = (selector: string) => {
      if (selector === ':focus-visible') return keyboard;
      return matches(selector);
    };

    escape();

    await waitFor(() => expect(origin).toHaveFocus());
    expect(scroll).toHaveBeenCalledTimes(times);
  });

  it('leaves Esc to whoever is using it', async () => {
    await enter();
    fireEvent.click(legend('Alimentação'));

    const prevented = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    legend('Alimentação').dispatchEvent(prevented);
    fireEvent.keyDown(legend('Alimentação'), { key: 'Escape', repeat: true });
    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(address()).toBe(at(FOOD));
  });
});

describe('InsightsPage category that shows the summary', () => {
  it('cleans the address and pushes, so back stays on the page', async () => {
    await enter(at(UNKNOWN));
    await summary();

    fireEvent.click(legend('Alimentação'));
    expect(address()).toBe(at(FOOD));

    await browserBack('/insights');
    expect(await summary()).toBeInTheDocument();
    await browserBack('/dashboard');
  });

  it('keeps one entry when the pushed category is gone from the data', async () => {
    await enter();
    fireEvent.click(legend('Alimentação'));
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      const reply = await answerWith()(config);
      if (config.url !== '/overview/insights') return reply;
      const data = reply.data as FinancialInsights;
      const without = data.history.map((item) => ({
        ...item,
        categories: item.categories.filter((category) => category.categoryId !== FOOD),
      }));
      return { data: { ...data, history: without } };
    });
    await act(() => client.invalidateQueries());
    await summary();

    fireEvent.click(legend('Transporte'));

    await browserBack('/insights');
    await browserBack('/dashboard');
  });
});

describe('InsightsPage entries link while the period differs', () => {
  const link = () => inPanel().queryByRole('link', { name: 'Ver 3 lançamentos' });
  const failNext = async (next: number) => {
    const view = await enter(at(FOOD));
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/overview/insights') throw new Error('down');
      return answerWith()(config);
    });
    mocks.periodId = `p${next}`;
    view.rerender(pageTree(client));
    expect(await screen.findByText(INSIGHTS_ERROR)).toBeInTheDocument();
    return view;
  };

  it('selects the period on screen before leaving', async () => {
    await failNext(10);

    fireEvent.click(link()!);

    expect(mocks.setPeriod).toHaveBeenCalledWith('p11');
  });

  it('has no link when the selector does not list the period on screen', async () => {
    const view = await failNext(10);
    mocks.listed = ['p9', 'p10'];
    view.rerender(pageTree(client));

    expect(link()).not.toBeInTheDocument();
  });
});

describe('InsightsPage subscriptions', () => {
  const answering = (subscriptions: () => unknown) =>
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/transactions/subscriptions') return { data: subscriptions() };
      if (config.url === '/recurring-transactions/from-subscription') {
        return { data: { nextExecution: '2026-11-05T03:00:00.000Z' } };
      }
      return answerWith()(config);
    });
  const title = 'Possíveis assinaturas';

  it('has no block without candidates', async () => {
    await enter();

    expect(screen.queryByText(title)).not.toBeInTheDocument();
  });

  it('lists the candidates and converts one', async () => {
    answering(() => [candidate]);
    await enter();

    expect(await screen.findByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Converter em recorrente/ }));

    await waitFor(() =>
      expect(mocks.request.mock.calls.map(([config]) => config.url)).toContain(
        '/recurring-transactions/from-subscription'
      )
    );
  });

  it('says it failed and tries again', async () => {
    let isDown = true;
    answering(() => {
      if (isDown) throw new Error('down');
      return [candidate];
    });
    await enter();

    expect(await screen.findByText(SUBSCRIPTIONS_ERROR)).toBeInTheDocument();
    isDown = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText(candidate.title)).toBeInTheDocument();
    expect(screen.queryByText(SUBSCRIPTIONS_ERROR)).not.toBeInTheDocument();
  });
});
