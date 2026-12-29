import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import type { IHeaderProps } from '@/types/components-layout.type';
import type { IInsightsBody, IMoneyFlowBody } from '@/types/routes-categories.type';
import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../accounts/money-flow-section.test-utils';
import { historyCategory } from '../insights/insights.fixtures';
import { CATEGORY_PANEL_QUERY } from './category.constant';
import { createClient, createServer, NAMES, renderPage } from './page.fixtures';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// O cabeçalho real tem o sino e a barra lateral; aqui só o que a página pede a ele.
vi.mock('@/components/layout/header', async () => {
  const { PeriodNavigatorWrapper } = await import('@/components/layout/period-navigator-wrapper');
  return {
    Header: ({ title, actions, showPeriod }: IHeaderProps) => (
      <header>
        <h1>{title}</h1>
        {showPeriod && window.innerWidth >= 768 && <PeriodNavigatorWrapper />}
        {actions}
      </header>
    ),
  };
});

let client: QueryClient;
let server: ReturnType<typeof createServer>;
let isWide = true;
const mediaListeners = new Set<() => void>();
const resize = (wide: boolean) =>
  act(() => {
    isWide = wide;
    mediaListeners.forEach((listener) => listener());
  });

const answer = (override: (config: AxiosRequestConfig) => Promise<unknown> | undefined) =>
  mocks.request.mockImplementation((config: AxiosRequestConfig) => {
    const answered = override(config);
    if (answered) return answered;
    return server(config);
  });
const pending = () => new Promise(() => {});
const failure = () => Promise.reject({ status: 500, data: { error: 'Falhou' } });
const requested = (url: string) =>
  mocks.request.mock.calls.map(([config]) => config).filter((config) => config.url === url);

const tile = (name: string) =>
  screen.findByRole('button', { name: new RegExp(`^${name}: .*Ver detalhe$`) });
const tileNames = () =>
  screen
    .getAllByRole('button', { name: /Ver detalhe$/ })
    .map((button) => button.getAttribute('aria-label')!.split(':')[0]);
const panel = () => screen.getByRole('complementary', { name: 'Detalhe da categoria' });
const inPanel = () => within(panel());
const panelTitle = (name: string) => inPanel().findByRole('heading', { level: 2, name });
const grid = () => screen.getByRole('region', { name: 'Categorias' });
const cards = () => screen.getByRole('list', { name: 'Com movimento neste período' });
const shelf = () =>
  screen.getByRole('list', { name: /Sem movimento neste período|Suas categorias/ });
const previousPeriod = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
const money = (text: string) => text.replaceAll('R$ ', 'R$\u00a0');
// O seletor de período só responde depois que a lista de períodos chega.
const ready = async () => {
  await tile('Alimentação');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Período anterior' })).toBeEnabled()
  );
};

beforeEach(() => {
  client = createClient();
  server = createServer();
  isWide = true;
  window.innerWidth = 1024;
  mocks.request.mockImplementation(server);
  localStorage.clear();
  stubChartSize();
  window.history.replaceState(null, '', '/categories');
  mediaListeners.clear();
  window.matchMedia = vi.fn(
    (query: string) =>
      ({
        get matches() {
          return query === CATEGORY_PANEL_QUERY && isWide;
        },
        media: query,
        addEventListener: (_: string, listener: () => void) => mediaListeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => mediaListeners.delete(listener),
      }) as unknown as MediaQueryList
  );
});

afterEach(() => {
  cleanup();
  client.clear();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

// Período sem gasto: só as entradas dizem o que houve.
const onlyIncome = () => {
  answer((config) => {
    if (config.url === '/overview/money-flow') return failure();
    if (config.url !== '/overview/insights') return undefined;
    return server(config).then((body) => {
      const { data } = body as IInsightsBody;
      const history = data.history.map((item) => ({ ...item, categories: [] }));
      const spending = { ...data.spending, expense: 0 };
      return { data: { ...data, history, spending, categories: [] } };
    });
  });
};

describe('CategoriesPage', () => {
  it('splits the categories into cards and shelf, without pagination', async () => {
    renderPage(client);

    await ready();
    expect(tileNames()).toHaveLength(NAMES.length);
    expect(tileNames().slice(0, 3)).toEqual(['Alimentação', 'Transporte', 'Salário']);
    expect(within(cards()).getAllByRole('listitem')).toHaveLength(3);
    expect(requested('/categories/')[0].params).toBeUndefined();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nova categoria' })).toBeInTheDocument();
    expect(await panelTitle('Alimentação')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Resumo do período' })).not.toBeInTheDocument();
    expect(screen.queryByText(/^(Saiu|Entrou)$/)).not.toBeInTheDocument();
    expect(within(shelf()).getAllByRole('listitem').at(-1)).toHaveTextContent('Ocultas');
  });

  it('chooses by a card and by the shelf', async () => {
    renderPage(client);
    await ready();

    fireEvent.click(await tile('Transporte'));
    expect(await panelTitle('Transporte')).toBeInTheDocument();

    fireEvent.click(await tile('Salário'));
    expect(await panelTitle('Salário')).toBeInTheDocument();

    fireEvent.click(await tile('Lazer'));
    expect(await panelTitle('Lazer')).toBeInTheDocument();
    expect(within(shelf()).getByRole('button', { name: /^Lazer:/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('shows the bill without purchases and sends it from the panel', async () => {
    server = createServer({ unpostedMonths: [11] });
    mocks.request.mockImplementation(server);
    renderPage(client);
    await ready();

    fireEvent.click(await tile('Não detalhado'));

    expect(await panelTitle('Não detalhado')).toBeInTheDocument();
    expect(await tile('Não detalhado')).toHaveAttribute('aria-pressed', 'true');
    expect(inPanel().getByText('R$ 900,00', { selector: 'p' })).toBeInTheDocument();
    expect(await inPanel().findByRole('img', { name: /^Não detalhado, / })).toBeInTheDocument();
    expect(
      inPanel().getByText(
        'As compras desta fatura ainda não entraram. Envie a fatura e cada uma cai no card certo.'
      )
    ).toBeInTheDocument();
    expect(inPanel().getByRole('link', { name: 'Enviar a fatura' })).toHaveAttribute(
      'href',
      '/check-in'
    );
  });

  it('goes back to the first category when the new period has no open bill', async () => {
    server = createServer({ unpostedMonths: [11] });
    mocks.request.mockImplementation(server);
    renderPage(client);
    await ready();
    fireEvent.click(await tile('Não detalhado'));
    await panelTitle('Não detalhado');

    previousPeriod();

    expect(await panelTitle('Transporte')).toBeInTheDocument();
    expect(await tile('Transporte')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: /^Não detalhado:/ })).not.toBeInTheDocument();
  });

  it('turns a late income into a card without dropping the focus or the choice', async () => {
    const waiting: (() => void)[] = [];
    answer((config) =>
      config.url === '/overview/money-flow'
        ? new Promise((resolve) => waiting.push(() => resolve(server(config))))
        : undefined
    );
    renderPage(client);
    await ready();
    const early = await tile('Salário');
    expect(shelf()).toContainElement(early);
    expect(screen.getByTestId('income-card-skeleton')).toBeInTheDocument();
    act(() => early.focus());

    await act(async () => waiting.forEach((finish) => finish()));

    await waitFor(async () => expect(cards()).toContainElement(await tile('Salário')));
    expect(await tile('Salário')).toHaveFocus();
    expect(await panelTitle('Alimentação')).toBeInTheDocument();
    expect(screen.queryByTestId('income-card-skeleton')).not.toBeInTheDocument();
  });

  it('waits for the incomes before choosing when nothing has a card yet', async () => {
    const waiting: (() => void)[] = [];
    answer((config) => {
      if (config.url === '/overview/money-flow') {
        return new Promise((resolve) => waiting.push(() => resolve(server(config))));
      }
      if (config.url !== '/overview/insights') return undefined;
      return server(config).then((body) => {
        const { data } = body as IInsightsBody;
        const history = data.history.map((item) => ({ ...item, categories: [] }));
        const spending = { ...data.spending, expense: 0 };
        return { data: { ...data, history, spending, categories: [] } };
      });
    });
    renderPage(client);

    expect(await screen.findByTestId('income-card-skeleton')).toBeInTheDocument();
    expect(inPanel().getByTestId('category-panel-skeleton')).toBeInTheDocument();
    expect(inPanel().queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument();

    await waitFor(() => expect(waiting).toHaveLength(3));
    await act(async () => waiting.forEach((finish) => finish()));

    expect(await panelTitle('Salário')).toBeInTheDocument();
    expect(screen.queryByTestId('category-panel-skeleton')).not.toBeInTheDocument();
  });

  it('holds the panel for the incomes when the only card is the open bill', async () => {
    server = createServer({ unpostedMonths: [11] });
    const waiting: (() => void)[] = [];
    answer((config) => {
      if (config.url === '/overview/money-flow') {
        return new Promise((resolve) => waiting.push(() => resolve(server(config))));
      }
      if (config.url !== '/overview/insights') return undefined;
      return server(config).then((body) => {
        const { data } = body as IInsightsBody;
        const history = data.history.map((item) => ({
          ...item,
          categories: item.categories.filter((row) => row.categoryId === 'card-unposted'),
        }));
        return { data: { ...data, history, categories: [] } };
      });
    });
    renderPage(client);

    expect(await tile('Não detalhado')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('income-card-skeleton')).toBeInTheDocument();
    expect(inPanel().getByTestId('category-panel-skeleton')).toBeInTheDocument();
    expect(inPanel().queryByRole('heading', { level: 2 })).not.toBeInTheDocument();

    await waitFor(() => expect(waiting).toHaveLength(3));
    await act(async () => waiting.forEach((finish) => finish()));

    expect(await panelTitle('Salário')).toBeInTheDocument();
    expect(await tile('Não detalhado')).toHaveAttribute('aria-pressed', 'false');
  });

  it('gives a card to the spending of an income category without income', async () => {
    answer((config) => {
      if (config.url === '/overview/money-flow' && config.params.periodId === 'p11') {
        return server(config).then((body) => {
          const { data } = body as IMoneyFlowBody;
          return { data: { ...data, income: [] } };
        });
      }
      if (config.url !== '/overview/insights') return undefined;
      return server(config).then((body) => {
        const { data } = body as IInsightsBody;
        const row = historyCategory('Salário', 7000, { name: 'Salário' });
        const history = data.history.map((item) => {
          if (!item.isSelected) return item;
          return { ...item, categories: [...item.categories, row] };
        });
        const categories = [...data.categories, { ...data.categories[0]!, ...row }];
        return { data: { ...data, history, categories } };
      });
    });
    renderPage(client);
    await ready();

    await waitFor(async () =>
      expect(await tile('Salário')).toHaveAccessibleName(
        money('Salário: também saiu R$ 70,00. Ver detalhe')
      )
    );
    expect(cards()).toContainElement(await tile('Salário'));
    fireEvent.click(await tile('Salário'));
    expect(inPanel().getByText('Também saiu R$ 70,00')).toBeInTheDocument();
    expect(inPanel().queryByText(/Sem movimento neste período/)).not.toBeInTheDocument();
  });

  it('says nothing was posted and keeps the categories on the shelf', async () => {
    answer((config) => {
      if (config.url === '/overview/money-flow') {
        return Promise.resolve({
          data: { accounts: [], income: [], expenses: [], transfers: [], billPayments: [] },
        });
      }
      if (config.url !== '/overview/insights') return undefined;
      return server(config).then((body) => {
        const { data } = body as IInsightsBody;
        const history = data.history.map((item) => ({ ...item, categories: [] }));
        const spending = { ...data.spending, income: 0, expense: 0 };
        return { data: { ...data, history, spending, categories: [] } };
      });
    });
    renderPage(client);

    expect(
      await screen.findByRole('heading', { name: 'Nada lançado neste período' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fazer check-in' })).toHaveAttribute(
      'href',
      '/check-in'
    );
    expect(within(shelf()).getAllByRole('listitem')).toHaveLength(NAMES.length + 1);
  });

  it('does not say nothing was posted when what was spent has no card', async () => {
    server = createServer({ names: ['Lazer'] });
    mocks.request.mockImplementation(server);
    renderPage(client);
    await tile('Lazer');
    await waitFor(() => expect(requested('/overview/money-flow').length).toBeGreaterThan(0));

    expect(screen.queryByText('Nada lançado neste período')).not.toBeInTheDocument();
  });

  it('says the incomes failed in place of the cards and loads them again', async () => {
    onlyIncome();
    renderPage(client);

    const area = await screen.findByRole('region', { name: 'Categorias' });
    const message = await within(area).findByText('Não foi possível carregar as entradas.');
    expect(screen.queryByText('Nada lançado neste período')).not.toBeInTheDocument();

    mocks.request.mockImplementation(server);
    const retry = within(message.closest<HTMLElement>('[role="alert"]')!).getByRole('button', {
      name: 'Tentar de novo',
    });
    retry.focus();
    fireEvent.click(retry);

    expect(document.activeElement).toBe(grid());
    await waitFor(async () => expect(cards()).toContainElement(await tile('Salário')));
    expect(screen.queryByText('Não foi possível carregar as entradas.')).not.toBeInTheDocument();
  });

  it('shows the values error in place of the cards without a side panel', async () => {
    isWide = false;
    answer(({ url }) => (url === '/overview/insights' ? failure() : undefined));
    renderPage(client);
    await waitFor(() => expect(requested('/overview/insights')).toHaveLength(2));

    const area = await screen.findByRole('region', { name: 'Categorias' });
    const alert = await within(area).findByRole('alert');
    expect(alert).toHaveTextContent('Valores não carregaram');

    mocks.request.mockImplementation(server);
    const retry = within(alert).getByRole('button', { name: 'Tentar de novo' });
    retry.focus();
    fireEvent.click(retry);

    expect(document.activeElement).toBe(grid());
    await waitFor(async () => expect(await tile('Alimentação')).toHaveAccessibleName(/gasto de/));
    expect(within(grid()).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the period in the body on a phone', async () => {
    isWide = false;
    window.innerWidth = 390;
    renderPage(client);
    await ready();

    const navigator = screen.getByRole('button', { name: 'Período anterior' });
    expect(screen.getByRole('banner')).not.toContainElement(navigator);
    fireEvent.click(await tile('Transporte'));
    expect(await screen.findByRole('dialog', { name: 'Detalhe da categoria' })).toBeInTheDocument();
  });

  it('shows the block error when the list fails', async () => {
    answer(({ url }) => (url === '/categories/' ? failure() : undefined));
    renderPage(client);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar as categorias.');
    expect(screen.queryByText(/Nenhuma categoria/)).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Categorias' })).not.toBeInTheDocument();

    mocks.request.mockImplementation(server);
    const retry = within(alert).getByRole('button', { name: 'Tentar de novo' });
    retry.focus();
    fireEvent.click(retry);

    await ready();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('keeps the categories and the actions when the values fail', async () => {
    answer(({ url }) => (url === '/overview/insights' ? failure() : undefined));
    renderPage(client);

    // A lista de períodos chega depois e refaz a consulta: espera a segunda falha.
    await waitFor(() => expect(requested('/overview/insights')).toHaveLength(2));
    await waitFor(async () =>
      expect(await tile('Lazer')).toHaveAccessibleName('Lazer: valor indisponível. Ver detalhe')
    );
    expect(inPanel().getByText('Valores não carregaram')).toBeInTheDocument();
    expect(within(grid()).queryByRole('alert')).not.toBeInTheDocument();
    expect(tileNames()).toEqual(NAMES);
    expect(screen.getByRole('heading', { name: 'Suas categorias' })).toBeInTheDocument();
    expect(inPanel().getByRole('button', { name: 'Ocultar Alimentação' })).toBeInTheDocument();

    mocks.request.mockImplementation(server);
    fireEvent.click(inPanel().getByRole('button', { name: 'Tentar de novo' }));

    await waitFor(() => expect(tileNames()[1]).toBe('Transporte'));
    expect(screen.queryByText('Valores não carregaram')).not.toBeInTheDocument();
  });

  it('treats values paused without network as an error', async () => {
    renderPage(client);
    await ready();

    onlineManager.setOnline(false);
    previousPeriod();

    expect(await inPanel().findByText('Valores não carregaram')).toBeInTheDocument();
    expect(await tile('Alimentação')).toHaveAccessibleName(/valor indisponível/);
  });

  it('shows expenses while income is still loading', async () => {
    answer(({ url }) =>
      url === '/overview/money-flow' ? (pending() as Promise<unknown>) : undefined
    );
    renderPage(client);

    await waitFor(async () => expect(await tile('Alimentação')).toHaveAccessibleName(/gasto de/));
    expect(await tile('Salário')).toHaveAccessibleName('Salário: carregando valor. Ver detalhe');
    fireEvent.click(await tile('Salário'));
    expect(inPanel().queryByText('—')).not.toBeInTheDocument();
    expect(
      within(await tile('Salário').then((b) => b.closest('li')!)).queryByText('nunca usada')
    ).toBe(null);
  });

  it('says the incomes failed and loads them again', async () => {
    answer(({ url }) => (url === '/overview/money-flow' ? failure() : undefined));
    renderPage(client);
    await ready();

    fireEvent.click(await tile('Salário'));
    expect(
      await inPanel().findByText('Não foi possível carregar as entradas.')
    ).toBeInTheDocument();

    mocks.request.mockImplementation(server);
    fireEvent.click(inPanel().getByRole('button', { name: 'Tentar de novo' }));

    await waitFor(async () =>
      expect(await tile('Salário')).toHaveAccessibleName(
        money('Salário: entrou R$ 5.000,00, na média. Ver detalhe')
      )
    );
    expect(inPanel().getByRole('img', { name: /Conta Exemplo/ })).toBeInTheDocument();
  });

  it('keeps the tiles busy while the period changes', async () => {
    renderPage(client);
    await ready();
    // A lista de períodos chega depois e troca a chave da primeira consulta.
    await waitFor(() => expect(grid()).toHaveAttribute('aria-busy', 'false'));

    answer(({ url }) =>
      url === '/overview/insights' ? (pending() as Promise<unknown>) : undefined
    );
    previousPeriod();

    await waitFor(() => expect(grid()).toHaveAttribute('aria-busy', 'true'));
    expect(grid()).toHaveClass('opacity-60');
    expect(await tile('Alimentação')).toHaveAccessibleName(/gasto de/);
    expect(screen.queryByText(/Carregando/)).not.toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Carregando categorias' })).not.toBeInTheDocument();
    const content = inPanel().getByRole('heading', { level: 2 }).closest('[aria-busy]');
    expect(content).toHaveAttribute('aria-busy', 'true');
    expect(content).toHaveClass('opacity-60');
  });

  it('follows the selected category across periods', async () => {
    renderPage(client);
    await ready();

    const chosen = await tile('Alimentação');
    fireEvent.click(chosen);
    chosen.focus();
    previousPeriod();

    await waitFor(() => expect(tileNames()[0]).toBe('Transporte'));
    expect(await tile('Alimentação')).toHaveAttribute('aria-pressed', 'true');
    expect(await tile('Alimentação')).toHaveFocus();
    expect(await panelTitle('Alimentação')).toBeInTheDocument();
  });

  it('pins the category shown before a column changes the period', async () => {
    renderPage(client);
    await ready();

    fireEvent.click(inPanel().getByRole('button', { name: /^Ver outubro:/ }));

    await waitFor(() => expect(tileNames()[0]).toBe('Transporte'));
    expect(await panelTitle('Alimentação')).toBeInTheDocument();
  });

  it('hides a category and moves the focus', async () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    renderPage(client);
    await ready();

    fireEvent.click(inPanel().getByRole('button', { name: 'Ocultar Alimentação' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar/ }));

    await waitFor(async () => expect(await tile('Transporte')).toHaveFocus());
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'DELETE', url: '/categories/delete/Alimentação' })
    );
    expect(toast.success).toHaveBeenCalledWith('Alimentação ocultada. Está em Ocultas.');
    expect(tileNames()).not.toContain('Alimentação');
    expect(await tile('Transporte')).toHaveAttribute('aria-pressed', 'true');
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    for (const key of categoryDataQueryKeys()) expect(keys).toContainEqual(key);
  });

  it('keeps the category and says why when it cannot be removed', async () => {
    renderPage(client);
    await ready();
    answer(({ method }) =>
      method === 'DELETE'
        ? Promise.reject({ status: 400, data: { error: 'Categoria em uso' } })
        : undefined
    );

    fireEvent.click(inPanel().getByRole('button', { name: 'Ocultar Alimentação' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar/ }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(vi.mocked(toast.error).mock.calls[0][0]).toBe('Categoria em uso');
    expect(await tile('Alimentação')).toBeInTheDocument();
  });

  it('opens the sheet on a narrow screen', async () => {
    isWide = false;
    renderPage(client);
    await ready();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(await tile('Transporte'));

    const sheet = await screen.findByRole('dialog', { name: 'Detalhe da categoria' });
    expect(
      within(sheet).getByRole('heading', { level: 2, name: 'Transporte' })
    ).toBeInTheDocument();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => expect(await tile('Transporte')).toHaveFocus());
  });

  it('closes the sheet and focuses the next tile after hiding from it', async () => {
    isWide = false;
    renderPage(client);
    await ready();

    fireEvent.click(await tile('Alimentação'));
    const sheet = await screen.findByRole('dialog', { name: 'Detalhe da categoria' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Ocultar Alimentação' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar/ }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => expect(await tile('Transporte')).toHaveFocus());
  });

  it('says an own category was removed', async () => {
    server = createServer({ own: ['Academia'] });
    mocks.request.mockImplementation(server);
    renderPage(client);
    await ready();

    fireEvent.click(await screen.findByRole('button', { name: /^Academia, sua: / }));
    fireEvent.click(inPanel().getByRole('button', { name: 'Remover Academia' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar/ }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Categoria removida'));
  });

  it.each([
    ['the delete is in flight', 'DELETE'],
    ['the list is reloading', 'GET'],
  ])('removes only once while %s', async (_, stuck) => {
    renderPage(client);
    await ready();
    answer(({ url, method }) => {
      const isStuck = stuck === 'DELETE' ? method === 'DELETE' : url === '/categories/';
      if (isStuck) return pending() as Promise<unknown>;
      return undefined;
    });
    const hide = () => {
      fireEvent.click(inPanel().getByRole('button', { name: 'Ocultar Alimentação' }));
      fireEvent.click(screen.getByRole('button', { name: /Confirmar/ }));
    };
    const deletes = () => mocks.request.mock.calls.filter(([config]) => config.method === 'DELETE');

    hide();
    await waitFor(() => expect(deletes()).toHaveLength(1));
    if (stuck === 'GET') await waitFor(() => expect(toast.success).toHaveBeenCalled());
    hide();
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expect(deletes()).toHaveLength(1);
  });

  it('hides another category while the first removal is in flight', async () => {
    renderPage(client);
    await ready();
    answer(({ method }) => (method === 'DELETE' ? (pending() as Promise<unknown>) : undefined));
    const hide = (name: string) => {
      fireEvent.click(inPanel().getByRole('button', { name: `Ocultar ${name}` }));
      fireEvent.click(screen.getByRole('button', { name: /Confirmar/ }));
    };
    const deletes = () => mocks.request.mock.calls.filter(([config]) => config.method === 'DELETE');

    hide('Alimentação');
    fireEvent.click(await tile('Transporte'));
    hide('Transporte');

    await waitFor(() => expect(deletes()).toHaveLength(2));
    fireEvent.click(await tile('Alimentação'));
    hide('Alimentação');
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(deletes()).toHaveLength(2);
  });

  it('keeps the sheet of another category open when a removal finishes', async () => {
    isWide = false;
    renderPage(client);
    await ready();
    let finish = () => {};
    answer((config) =>
      config.method === 'DELETE'
        ? new Promise((resolve) => {
            finish = () => resolve(server(config));
          })
        : undefined
    );

    fireEvent.click(await tile('Alimentação'));
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar Alimentação' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar/ }));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(await tile('Transporte'));
    const sheet = await screen.findByRole('dialog', { name: 'Detalhe da categoria' });
    await act(async () => finish());

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('Alimentação')).not.toBeInTheDocument());
    expect(sheet).toBeInTheDocument();
    expect(
      within(sheet).getByRole('heading', { level: 2, name: 'Transporte' })
    ).toBeInTheDocument();
  });

  it('keeps the category whose panel is in use when the order changes', async () => {
    renderPage(client);
    await ready();

    act(() => inPanel().getByRole('button', { name: 'Ocultar Alimentação' }).focus());
    previousPeriod();

    await waitFor(() => expect(tileNames()[0]).toBe('Transporte'));
    expect(await panelTitle('Alimentação')).toBeInTheDocument();
  });

  it('opens the sheet without focusing a column', async () => {
    isWide = false;
    renderPage(client);
    await ready();

    fireEvent.click(await tile('Transporte'));

    const sheet = await screen.findByRole('dialog', { name: 'Detalhe da categoria' });
    await waitFor(() => expect(sheet).toHaveFocus());
  });

  it('closes the sheet for good when the side panel appears', async () => {
    isWide = false;
    renderPage(client);
    await ready();
    fireEvent.click(await tile('Transporte'));
    await screen.findByRole('dialog', { name: 'Detalhe da categoria' });

    resize(true);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await panelTitle('Transporte')).toBeInTheDocument();

    resize(false);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mounts no hidden panel on a narrow screen', async () => {
    isWide = false;
    renderPage(client);
    await ready();
    await waitFor(() => expect(grid()).toHaveAttribute('aria-busy', 'false'));

    expect(screen.queryByRole('complementary', { hidden: true })).not.toBeInTheDocument();
    expect(requested('/overview/insights/places')).toHaveLength(0);
  });

  it('shows no empty panel when there is no category', async () => {
    server = createServer({ names: [] });
    mocks.request.mockImplementation(server);
    renderPage(client);

    await screen.findByRole('region', { name: 'Categorias' });

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
