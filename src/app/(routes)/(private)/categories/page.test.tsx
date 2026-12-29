import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import type { IHeaderProps } from '@/types/components-layout.type';
import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../accounts/money-flow-section.test-utils';
import { CATEGORY_PANEL_QUERY } from './category.constant';
import { createClient, createServer, NAMES, renderPage } from './page.fixtures';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro, pausa e placeholder são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/components/layout/header', () => ({
  Header: ({ title, actions }: IHeaderProps) => (
    <header>
      <h1>{title}</h1>
      {actions}
    </header>
  ),
}));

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
const grid = () => screen.getByRole('list', { name: 'Categorias' });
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

describe('CategoriesPage', () => {
  it('shows every category without pagination', async () => {
    renderPage(client);

    await ready();
    expect(tileNames()).toHaveLength(NAMES.length);
    expect(tileNames().slice(0, 3)).toEqual(['Alimentação', 'Transporte', 'Salário']);
    expect(requested('/categories/')[0].params).toBeUndefined();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nova categoria' })).toBeInTheDocument();
    expect(await panelTitle('Alimentação')).toBeInTheDocument();
    expect(screen.getByText('− R$ 1.200')).toBeInTheDocument();
    const cells = within(grid()).getAllByRole('listitem');
    expect(cells.at(-1)).toHaveTextContent('Ocultas');
  });

  it('shows the block error when the list fails', async () => {
    answer(({ url }) => (url === '/categories/' ? failure() : undefined));
    renderPage(client);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar as categorias.');
    expect(screen.queryByText(/Nenhuma categoria/)).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Categorias' })).not.toBeInTheDocument();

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
    expect(screen.getByText('Valores não carregaram')).toBeInTheDocument();
    expect(tileNames()).toEqual(NAMES);
    expect(screen.getByText('Valores indisponíveis')).toBeInTheDocument();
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
      within(await tile('Salário').then((b) => b.closest('li')!)).queryByText('Nunca usada')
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

    await screen.findByRole('list', { name: 'Categorias' });

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
