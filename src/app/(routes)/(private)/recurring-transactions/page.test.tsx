import type { RecurringSuggestion, RecurringTransactionListItem } from '@/api/generated';
import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { queryClient } from '@/contexts';
import { PeriodProvider } from '@/contexts/period-provider';
import type { IHeaderTitleMockProps } from '@/types/components-layout.type';
import type { ICardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RecurringTransactionsPage from './page';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: pendência, erro, pausa e releitura são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ nameById: new Map([['a1', 'Banco Exemplo']]), defaultAccountId: 'a1' }),
}));
vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: IHeaderTitleMockProps) => <h1>{title}</h1>,
}));
vi.mock('@/forms/upsert-transaction-recurring.form', () => ({
  UpsertTransactionRecurringForm: () => <p>formulário de recorrente</p>,
}));

const LIST_URL = '/recurring-transactions/';
const SUGGESTIONS_URL = '/recurring-transactions/suggestions';
const BATCH_URL = '/recurring-transactions/from-suggestions';
const PERIODS_URL = '/user/financial-periods';

const recurring = (
  overrides: Partial<RecurringTransactionListItem> = {}
): RecurringTransactionListItem => ({
  id: 'rent',
  userId: 'user-1',
  type: 'expense',
  title: 'Aluguel Exemplo',
  amount: 150000,
  categoryId: 'c1',
  accountId: null,
  frequency: 'monthly',
  dayOfMonth: 15,
  dayOfWeek: null,
  startDate: null,
  totalInstallments: null,
  executedInstallments: 0,
  nextExecution: '2026-12-15T03:00:00.000Z',
  isActive: true,
  description: null,
  idempotencyKey: null,
  statementKey: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  lastPayment: null,
  ...overrides,
});

const SALARY = recurring({
  id: 'salary',
  type: 'income',
  title: 'Salário Exemplo',
  amount: 500000,
  dayOfMonth: 20,
  nextExecution: '2026-12-20T03:00:00.000Z',
});
const RENT = recurring();

const suggestion = (overrides: Partial<RecurringSuggestion> = {}): RecurringSuggestion => ({
  key: 'internet exemplo',
  type: 'expense',
  title: 'Internet Exemplo',
  amount: 10000,
  minAmount: 10000,
  maxAmount: 10000,
  categoryId: 'c1',
  accountId: 'a1',
  frequency: 'monthly',
  dayOfMonth: 12,
  dayOfWeek: null,
  occurrences: 2,
  lastDate: '2026-11-12T03:00:00.000Z',
  isMissing: false,
  isSuggested: true,
  ...overrides,
});

const INTERNET = suggestion();
const PAY = suggestion({
  key: 'pagamento exemplo',
  type: 'income',
  title: 'Pagamento Exemplo',
  amount: 200000,
  dayOfMonth: 8,
  lastDate: '2026-12-08T03:00:00.000Z',
});

const period = (id: string, startDate: string, endDate: string, isCurrent: boolean) => ({
  id,
  startDate,
  endDate,
  isCurrent,
});
const PERIODS = [
  period('past', '2026-11-05T03:00:00.000Z', '2026-12-05T03:00:00.000Z', false),
  period('now', '2026-12-05T03:00:00.000Z', '2027-01-05T03:00:00.000Z', true),
];

let listed: RecurringTransactionListItem[] = [];
let total: number | null = null;
let suggested: RecurringSuggestion[] = [];
let periods = PERIODS;
let failsList = false;
let failsSuggestions = false;

const answer = async (config: AxiosRequestConfig) => {
  if (config.url === SUGGESTIONS_URL) {
    if (failsSuggestions) throw new Error('falhou');
    return { data: suggested };
  }
  if (config.url === BATCH_URL) {
    listed = [RENT];
    suggested = [];
    return { data: [RENT] };
  }
  if (config.method === 'DELETE') {
    listed = listed.filter(({ id }) => !config.url?.endsWith(id));
    return {};
  }
  if (config.url === LIST_URL) {
    if (failsList) throw new Error('falhou');
    let count = listed.length;
    if (total !== null) count = total;
    return { data: listed, pagination: { total: count, totalPages: 1, page: 1, limit: 100 } };
  }
  if (config.url === PERIODS_URL) return { data: periods };
  return { data: [{ id: 'c1', name: 'Contas' }] };
};

const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
  <NuqsTestingAdapter hasMemory>
    <QueryClientProvider client={queryClient}>
      <PeriodProvider>
        <SidebarProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </SidebarProvider>
      </PeriodProvider>
    </QueryClientProvider>
  </NuqsTestingAdapter>
);

const renderPage = () => render(<RecurringTransactionsPage />, { wrapper });

const listRequests = () =>
  mocks.request.mock.calls.filter(([config]) => config.url === LIST_URL && config.method === 'GET');

const tableHeading = () => screen.findByRole('heading', { name: 'Suas recorrentes' });
const gauge = () => screen.getByRole('heading', { name: 'Fixo por mês' }).closest('div.size-full')!;
const calendarTitle = () => screen.findByRole('heading', { name: '5 dez a 4 jan' });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-10T15:00:00.000Z');
  listed = [SALARY, RENT];
  total = null;
  suggested = [];
  periods = PERIODS;
  failsList = false;
  failsSuggestions = false;
  queryClient.setDefaultOptions({ queries: { retry: false } });
  mocks.request.mockReset();
  mocks.request.mockImplementation(answer);
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

describe('RecurringTransactionsPage with recurrences', () => {
  it('asks for the whole list once, paused ones included', async () => {
    renderPage();
    await tableHeading();

    expect(listRequests()).toHaveLength(1);
    expect(listRequests()[0]![0].params).toEqual({ includeInactive: true, page: 1, limit: 100 });
  });

  it('shows the table, the gauge and the calendar of the current period', async () => {
    renderPage();
    await tableHeading();

    expect(screen.getByRole('table')).toHaveTextContent('Aluguel Exemplo');
    expect(await calendarTitle()).toBeInTheDocument();
    expect(gauge()).toHaveTextContent('30%');
    expect(screen.queryByText('só os itens desta página')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sugest/ })).not.toBeInTheDocument();
  });

  it('shows skeletons while the list is on the way', () => {
    mocks.request.mockImplementation(() => new Promise(() => {}));
    renderPage();

    expect(screen.getByRole('status', { name: 'Carregando recorrentes' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Carregando medidor' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Carregando calendário' })).toBeInTheDocument();
  });

  it('keeps the calendar as a skeleton without a current period', async () => {
    periods = [];
    renderPage();
    await tableHeading();

    expect(screen.getByRole('status', { name: 'Carregando calendário' })).toBeInTheDocument();
    expect(gauge()).toHaveTextContent('30%');
  });

  it('paginates above one hundred and says the gauge counts this page only', async () => {
    total = 101;
    renderPage();
    await tableHeading();

    expect(screen.getByRole('navigation', { name: 'Paginação' })).toBeInTheDocument();
    expect(gauge()).toHaveTextContent('só os itens desta página');
  });

  it('links the hovered row and the clicked day', async () => {
    renderPage();
    await tableHeading();
    await calendarTitle();
    const row = within(screen.getByRole('table')).getByText('Aluguel Exemplo').closest('tr')!;
    const day = screen.getByRole('button', { name: /15 de dezembro/ });
    const idle = day.className;

    fireEvent.mouseEnter(row);
    expect(day.className).not.toBe(idle);
    fireEvent.mouseLeave(row);
    expect(day.className).toBe(idle);

    fireEvent.click(day);
    expect(row.className).toContain('bg-primary-strong/10');
  });

  it('sends the focus to the table title after a removal', async () => {
    renderPage();
    const heading = await tableHeading();
    const table = screen.getByRole('table');

    fireEvent.pointerDown(within(table).getByRole('button', { name: 'Ações de Aluguel Exemplo' }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Remover' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(heading).toHaveFocus());
  });
});

describe('RecurringTransactionsPage with recurrences and suggestions', () => {
  const openSuggestions = async () => {
    const button = await screen.findByRole('button', { name: '2 sugestões' });
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Sugestões' });
    return { button, dialog };
  };

  beforeEach(() => {
    suggested = [INTERNET, PAY];
  });

  it('opens the list in a dialog and gives the focus back to the button', async () => {
    renderPage();
    const { button, dialog } = await openSuggestions();

    expect(within(dialog).getByRole('checkbox', { name: 'Internet Exemplo' })).toBeChecked();
    fireEvent.keyDown(dialog, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });

  it('keeps the dialog open when Escape only gives up an amount', async () => {
    renderPage();
    const { dialog } = await openSuggestions();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Editar valor de Internet Exemplo' })
    );

    const field = within(dialog).getByRole('textbox', { name: 'Valor de Internet Exemplo' });
    fireEvent.keyDown(field, { key: 'Escape' });

    expect(screen.getByRole('dialog', { name: 'Sugestões' })).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Editar valor de Internet Exemplo' })
    ).toHaveFocus();
  });

  it('closes the dialog after registering and focuses the table title', async () => {
    renderPage();
    const { dialog } = await openSuggestions();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cadastrar 2 marcadas' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const heading = await tableHeading();
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.queryByRole('button', { name: /sugest/ })).not.toBeInTheDocument();
  });

  it('hides only the button when the suggestions fail', async () => {
    failsSuggestions = true;
    renderPage();
    await tableHeading();

    await act(() => new Promise((resolve) => setTimeout(resolve)));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sugest/ })).not.toBeInTheDocument();
  });
});

describe('RecurringTransactionsPage with nothing registered', () => {
  beforeEach(() => {
    listed = [];
    suggested = [INTERNET, PAY];
  });

  it('shows the suggestions in place of the table and previews what is checked', async () => {
    renderPage();
    const box = await screen.findByRole('checkbox', { name: 'Internet Exemplo' });
    await calendarTitle();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(gauge()).toHaveTextContent('5%');
    expect(screen.getByRole('button', { name: /12 de dezembro/ })).toBeInTheDocument();

    fireEvent.click(box);

    expect(gauge()).toHaveTextContent('0%');
    expect(screen.queryByRole('button', { name: /12 de dezembro/ })).not.toBeInTheDocument();
  });

  it('swaps to the table after registering and focuses its title', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Cadastrar 2 marcadas' }));

    const heading = await tableHeading();
    await waitFor(() => expect(heading).toHaveFocus());
  });

  it('offers a new one when nothing repeats', async () => {
    suggested = [];
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Nada se repetiu ainda' })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Nova recorrente' }));

    expect(await screen.findByText('formulário de recorrente')).toBeInTheDocument();
  });

  it('shows the error of the suggestions in place of the list and retries', async () => {
    failsSuggestions = true;
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as sugestões.'
    );
    expect(gauge()).toHaveTextContent('Cadastre o salário');

    failsSuggestions = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('checkbox', { name: 'Internet Exemplo' })).toBeInTheDocument();
  });
});

describe('RecurringTransactionsPage without the list', () => {
  const expectOnlyTheError = async () => {
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as recorrentes.'
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fixo por mês' })).not.toBeInTheDocument();
    expect(screen.queryByRole('status', { name: /Carregando/ })).not.toBeInTheDocument();
  };

  it('shows one error in place of the three cards and asks again', async () => {
    failsList = true;
    renderPage();
    await expectOnlyTheError();

    failsList = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await tableHeading()).toBeInTheDocument();
  });

  it('counts a paused request without data as an error', async () => {
    onlineManager.setOnline(false);
    renderPage();

    await expectOnlyTheError();
  });
});
