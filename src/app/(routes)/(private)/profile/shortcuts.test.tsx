import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountsShortcut } from './accounts-shortcut';
import { CategoriesShortcut } from './categories-shortcut';
import { OvertimeShortcut } from './overtime-shortcut';
import { RecurringShortcut } from './recurring-shortcut';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro e pausa são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));

const account = (name: string, day: string, freshness = 'fresh') => ({
  id: name,
  name,
  type: 'checking',
  isActive: true,
  freshness,
  dataThrough: `2026-12-${day}T15:00:00.000Z`,
});

const recurring = (title: string, type: string, amount: number) => ({
  id: title,
  title,
  type,
  amount,
  frequency: 'monthly',
  isActive: true,
  nextExecution: '2027-01-05T15:00:00.000Z',
});

const company = (name: string, amount: number) => ({
  companyId: name,
  companyName: name,
  hours: 1,
  amount,
});

const summary = (amounts: number[]) => ({
  data: {
    totalAmount: amounts.reduce((sum, amount) => sum + amount, 0),
    byCompany: amounts.map((amount, position) => company(`Empresa ${position + 1}`, amount)),
  },
});

const page = (total = 2, hasNext = false) => ({
  data: [recurring('Aluguel', 'expense', 350000), recurring('Salário', 'income', 650000)],
  pagination: { total, hasNext },
});

const FULL: Record<string, (config: AxiosRequestConfig) => unknown> = {
  '/accounts/': () => ({
    data: [account('Banco Alfa', '28'), account('Cartão Beta', '02', 'stale')],
  }),
  '/recurring-transactions/': () => page(),
  '/categories/': () => ({ data: [{ userId: 'u1' }, { userId: null }, { userId: null }] }),
  '/overtime/summary': (config) => {
    if (config.params.month === 11) return summary([75000]);
    return summary([64250, 22000]);
  },
};

const answerWith =
  (overrides: Partial<typeof FULL> = {}) =>
  async (config: AxiosRequestConfig) => {
    const answers = { ...FULL, ...overrides };
    return answers[config.url!]!(config);
  };

const fail = () => {
  throw new Error('falhou');
};

let client: QueryClient;

const show = (tile: React.ReactNode) =>
  render(
    <QueryClientProvider client={client}>
      <ul>{tile}</ul>
    </QueryClientProvider>
  );

// O primeiro é o painel: as linhas das contas também são listitem.
const content = () => screen.getAllByRole('listitem')[0]!.textContent;
const shows = (text: string) => waitFor(() => expect(content()).toContain(text));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-20T15:00:00.000Z');
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.request.mockImplementation(answerWith());
});

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  mocks.request.mockReset();
  vi.useRealTimers();
});

const TILES = [
  { title: 'Contas', href: '/accounts', url: '/accounts/', Tile: AccountsShortcut },
  {
    title: 'Recorrentes',
    href: '/recurring-transactions',
    url: '/recurring-transactions/',
    Tile: RecurringShortcut,
  },
  { title: 'Horas extras', href: '/overtime', url: '/overtime/summary', Tile: OvertimeShortcut },
  { title: 'Categorias', href: '/categories', url: '/categories/', Tile: CategoriesShortcut },
];

describe.each(TILES)('$title shortcut', ({ title, href, url, Tile }) => {
  it('shows loading, then data', async () => {
    show(<Tile />);

    expect(screen.getByRole('status', { name: `Carregando ${title}` })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: title })).toHaveAttribute('href', href);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('offers retry on error', async () => {
    mocks.request.mockImplementation(answerWith({ [url]: fail }));
    show(<Tile />);

    const retry = await screen.findByRole('button', { name: `Tentar de novo: ${title}` });
    expect(content()).toContain('— indisponível');
    expect(content()).not.toContain('R$');

    mocks.request.mockImplementation(answerWith());
    fireEvent.click(retry);

    // O botão some: o foco não pode cair no body.
    expect(screen.getByRole('link', { name: title })).toHaveFocus();
    await waitFor(() => expect(content()).not.toContain('— indisponível'));
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });

  it('lets the tap on the loading blocks reach the link', () => {
    const { container } = show(<Tile />);

    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons).toHaveLength(2);
    skeletons.forEach((skeleton) => expect(skeleton).toHaveClass('pointer-events-none'));
  });

  it('keeps focus on retry while offline, as the button stays', async () => {
    onlineManager.setOnline(false);
    show(<Tile />);

    const retry = await screen.findByRole('button', { name: `Tentar de novo: ${title}` });
    retry.focus();
    fireEvent.click(retry);

    expect(retry).toHaveFocus();
  });

  it('is unavailable, not loading forever, when offline', async () => {
    onlineManager.setOnline(false);
    show(<Tile />);

    expect(
      await screen.findByRole('button', { name: `Tentar de novo: ${title}` })
    ).toBeInTheDocument();
  });
});

describe('AccountsShortcut', () => {
  it('lists each account with its date, saying which one is late', async () => {
    show(<AccountsShortcut />);

    await shows('Banco Alfa');
    const [first, second] = screen.getAllByRole('listitem').slice(1);
    expect(first).toHaveTextContent('Cartão Betaatrasada, até 02/12');
    expect(second).toHaveTextContent('Banco Alfaaté 28/12');
  });

  it('says there is no data for an account without one', async () => {
    mocks.request.mockImplementation(
      answerWith({
        '/accounts/': () => ({
          data: [{ ...account('Banco Alfa', '28', 'empty'), dataThrough: null }],
        }),
      })
    );
    show(<AccountsShortcut />);

    await shows('sem dados');
  });

  it.each([
    ['fresh', '+2 em dia'],
    ['stale', '+2 contas'],
  ])('sums up what does not fit when the hidden ones are %s', async (freshness, more) => {
    const data = ['Alfa', 'Beta', 'Gama', 'Delta'].map((name) => account(name, '28', freshness));
    mocks.request.mockImplementation(answerWith({ '/accounts/': () => ({ data }) }));
    show(<AccountsShortcut />);

    await shows(more);
  });

  it('shows the action when empty', async () => {
    mocks.request.mockImplementation(answerWith({ '/accounts/': () => ({ data: [] }) }));
    show(<AccountsShortcut />);

    await shows('+ Cadastrar conta');
  });
});

describe('RecurringShortcut', () => {
  it('shows what comes in, what goes out and the next one', async () => {
    show(<RecurringShortcut />);

    await shows('entramR$ 6,5 mil');
    expect(content()).toContain('saemR$ 3,5 mil');
    expect(content()).toContain('Próxima: Aluguel em 05/01');
    expect(mocks.request.mock.calls[0]![0].params).toEqual({ includeInactive: false, limit: 100 });
  });

  it('cuts the title of the next one, never its date', async () => {
    show(<RecurringShortcut />);

    await shows('Próxima: Aluguel em 05/01');
    const date = screen.getByText('em 05/01', { exact: false, selector: 'span' });
    expect(date).toHaveClass('shrink-0');
    expect(date.closest('.truncate')).toBeNull();
    const title = date.previousElementSibling!;
    expect(title).toHaveTextContent('Próxima: Aluguel');
    expect(title).toHaveClass('min-w-0', 'truncate');
    // No celular estreito a palavra fixa sai da vista, não do leitor de tela.
    expect(screen.getByText('Próxima:', { selector: 'span' })).toHaveClass('max-[390px]:sr-only');
  });

  it('lets the two sides wrap when their amounts do not fit side by side', async () => {
    show(<RecurringShortcut />);

    await shows('entram');
    const block = screen.getByText('saem', { exact: false, selector: 'span' }).closest('div')!;
    expect(block).toHaveClass('min-w-min', 'pb-0.5');
    expect(block.parentElement).toHaveClass('flex-wrap');
  });

  it('shows a single block when there is only one side', async () => {
    mocks.request.mockImplementation(
      answerWith({
        '/recurring-transactions/': () => ({
          data: [recurring('Aluguel', 'expense', 350000)],
          pagination: { total: 1, hasNext: false },
        }),
      })
    );
    show(<RecurringShortcut />);

    await shows('saem');
    expect(content()).not.toContain('entram');
  });

  it('shows the count without amounts past one page', async () => {
    mocks.request.mockImplementation(
      answerWith({ '/recurring-transactions/': () => page(104, true) })
    );
    show(<RecurringShortcut />);

    await shows('104 ativas');
    expect(content()).not.toContain('R$');
    expect(content()).toContain('Próxima: Aluguel em 05/01');
  });

  it('shows the action when empty', async () => {
    mocks.request.mockImplementation(
      answerWith({
        '/recurring-transactions/': () => ({ data: [], pagination: { total: 0, hasNext: false } }),
      })
    );
    show(<RecurringShortcut />);

    await shows('+ Cadastrar a primeira');
    expect(content()).not.toContain('R$');
  });
});

describe('OvertimeShortcut', () => {
  it('shows each company and how much the month passed the previous one', async () => {
    show(<OvertimeShortcut />);

    await shows('Empresa 1R$ 643');
    expect(content()).toContain('Empresa 2R$ 220');
    expect(content()).toContain('dezembro até agora');
    await shows('15% que nov.');
  });

  const blockOf = (name: string) => screen.getByText(name).parentElement!;
  const answerCompanies = (amounts: number[]) =>
    mocks.request.mockImplementation(answerWith({ '/overtime/summary': () => summary(amounts) }));

  it('gives three very unequal companies rows that never go below their text', async () => {
    answerCompanies([300000, 40000, 2000]);
    show(<OvertimeShortcut />);

    await shows('Empresa 3R$ 20');
    ['Empresa 1', 'Empresa 2', 'Empresa 3'].forEach((name) => {
      expect(blockOf(name)).toHaveClass('min-h-min');
      expect(blockOf(name)).toHaveStyle({ flexGrow: '1' });
    });
  });

  it('never holds a small company narrower than its amount', async () => {
    answerCompanies([1000000, 120000]);
    show(<OvertimeShortcut />);

    await shows('Empresa 2R$ 1,2 mil');
    expect(blockOf('Empresa 2')).toHaveClass('min-w-min');
    expect(blockOf('Empresa 2')).toHaveStyle({ flexGrow: '120000' });
    expect(blockOf('Empresa 2').parentElement).toHaveClass('flex-wrap');
    expect(screen.getByText('R$ 1,2 mil')).toHaveClass('min-w-[52px]', 'tablet:min-w-12');
  });

  it('hides the delta when last month fails', async () => {
    mocks.request.mockImplementation(
      answerWith({
        '/overtime/summary': (config) => {
          if (config.params.month === 11) return fail();
          return summary([64250]);
        },
      })
    );
    show(<OvertimeShortcut />);

    await shows('Empresa 1');
    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(2));
    expect(content()).not.toContain('%');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the action when empty', async () => {
    mocks.request.mockImplementation(answerWith({ '/overtime/summary': () => summary([]) }));
    show(<OvertimeShortcut />);

    await shows('+ Registrar hora extra');
    expect(content()).toContain('dezembro até agora');
    expect(content()).not.toContain('%');
  });
});

describe('CategoriesShortcut', () => {
  it('counts own and app categories, asking for the whole list', async () => {
    show(<CategoriesShortcut />);

    await shows('1suas');
    expect(content()).toContain('2do app');
    expect(mocks.request.mock.calls[0]![0].params).toBeUndefined();
  });

  it('shows the action when empty', async () => {
    mocks.request.mockImplementation(
      answerWith({ '/categories/': () => ({ data: [{ userId: null }] }) })
    );
    show(<CategoriesShortcut />);

    await shows('+ Criar a sua');
    expect(content()).toContain('1do app');
  });
});
