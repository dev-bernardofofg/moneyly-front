import type { Account } from '@/api/generated/types/Account';
import type { CardBills } from '@/api/generated/types/CardBills';
import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import type { Transaction } from '@/api/generated/types/Transaction';
import { TooltipProvider } from '@/components/ui/tooltip';
import type {
  ICardBillsTestWrapperProps,
  DashboardBill,
  FreeBalanceEvent,
  ICalendarScenario,
} from '@/types/routes-dashboard.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PeriodCalendarSection } from './period-calendar-section';

const mocks = vi.hoisted(() => ({
  periods: [] as FinancialPeriodSummary[],
  selectedPeriodId: null as string | null,
  accounts: [] as Account[],
  rows: [] as Transaction[],
  isPending: false,
  isLoadingError: false,
  fetchStatus: 'idle',
  transactionsCall: vi.fn(),
  refetch: vi.fn(),
  isPeriodsError: false,
  periodsFetchStatus: 'idle',
  refetchPeriods: vi.fn(),
  markPaid: vi.fn(),
  unmarkPaid: vi.fn(),
  markOptions: vi.fn(),
}));

vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: mocks.selectedPeriodId, periods: mocks.periods }),
}));
vi.mock('@/hooks/use-accounts', () => ({ useAccounts: () => ({ accounts: mocks.accounts }) }));
vi.mock('@/api/generated/hooks/user/user', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetUserFinancialPeriods: () => ({
    isPending: mocks.periodsFetchStatus === 'paused',
    isLoadingError: mocks.isPeriodsError,
    fetchStatus: mocks.periodsFetchStatus,
    refetch: mocks.refetchPeriods,
  }),
}));
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetTransactions: (params: unknown, options: unknown) => {
    mocks.transactionsCall(params, options);
    let data: unknown;
    if (!mocks.isPending && !mocks.isLoadingError) data = { data: { data: mocks.rows } };
    const { isPending, isLoadingError, fetchStatus, refetch } = mocks;
    return { data, isPending, isLoadingError, fetchStatus, refetch };
  },
}));
vi.mock('@/api/generated/hooks/accounts/accounts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostAccountsIdBillPayment: (options: unknown) => {
    mocks.markOptions(options);
    return { mutate: mocks.markPaid, isPending: false };
  },
  useDeleteAccountsIdBillPaymentDueDate: () => ({ mutate: mocks.unmarkPaid, isPending: false }),
}));

const at = (day: string) => `${day}T03:00:00.000Z`;

const PERIOD: FinancialPeriodSummary = {
  id: 'current',
  startDate: at('2026-12-05'),
  endDate: at('2027-01-05'),
  label: 'Dezembro',
  transactionCount: 0,
  isCurrent: true,
};
const PAST_PERIOD: FinancialPeriodSummary = {
  ...PERIOD,
  id: 'past',
  startDate: at('2026-11-05'),
  endDate: at('2026-12-05'),
  isCurrent: false,
};

const NEXT_PAYMENT = { date: at('2027-01-05'), salary: 500000, overtime: 40000, total: 540000 };

const bill = (
  accountId: string,
  dueDay: string | null,
  total = 19448,
  overrides: Partial<DashboardBill> = {}
): DashboardBill => {
  let dueDate: string | null = null;
  if (dueDay) dueDate = at(dueDay);
  return {
    accountId,
    name: 'Crédito Nubank',
    closingDay: 27,
    dueDay: 4,
    dueDate,
    closingDate: null,
    payment: null,
    lastPaid: null,
    limit: null,
    total,
    projected: 0,
    informed: null,
    categories: [],
    ...overrides,
  };
};

const cardEvent = (accountId: string, day: string, amount: number): FreeBalanceEvent => ({
  date: at(day),
  kind: 'card_bill',
  name: 'Crédito Nubank',
  amount,
  accountId,
});

const expense = (day: string, title: string, amount: number): Transaction => ({
  id: `${day}-${title}`,
  type: 'expense',
  title,
  amount,
  description: null,
  date: at(day),
  periodId: 'current',
  recurringTransactionId: null,
  accountId: 'checking',
  createdAt: at(day),
  updatedAt: at(day),
  category: { id: 'food', name: 'Alimentação' },
});

const account = (type: Account['type'], dataThrough: string | null) =>
  ({ id: `${type}-${dataThrough}`, type, dataThrough }) as Account;

const category = (id: string, name: string, amount: number) => ({ categoryId: id, name, amount });

const INTER = bill('inter', '2027-01-07', 70000, {
  name: 'Cartão Inter',
  limit: { total: 500000, used: 120000, available: 380000 },
  categories: [
    category('ride', 'Transporte', 40000),
    category('food', 'Alimentação', 20000),
    category('a', 'A', 4000),
    category('b', 'B', 3000),
    category('c', 'C', 2000),
    category('d', 'D', 1000),
  ],
});
const NUBANK = bill('nubank', '2027-01-10', 30000, {
  name: 'Cartão Nubank',
  payment: { paidAt: at('2026-12-09'), source: 'import' },
  categories: [category('food', 'Alimentação', 30000)],
});

const LAST_PAID = {
  dueDate: at('2026-12-10'),
  total: 30000,
  payment: { paidAt: at('2026-12-09'), source: 'manual' as const },
};

const INFORMED_AT = at('2026-12-13');

const wrapper = ({ children }: ICardBillsTestWrapperProps) => (
  <QueryClientProvider client={new QueryClient()}>
    <TooltipProvider>{children}</TooltipProvider>
  </QueryClientProvider>
);

const renderCalendar = (scenario: ICalendarScenario = {}) => {
  const {
    rows = [],
    bills = [],
    events = [],
    periods = [PERIOD],
    selectedPeriodId = null,
    accounts = [],
    mode = 'open',
    total = 100000,
    transactionsPending = false,
    transactionsError = false,
    transactionsPaused = false,
    periodsError = false,
    periodsPaused = false,
    forecastLoading = false,
    forecastError = false,
    billsLoading = false,
    billsError = false,
  } = scenario;
  mocks.rows = rows;
  mocks.periods = periods;
  mocks.selectedPeriodId = selectedPeriodId;
  mocks.accounts = accounts;
  mocks.isPending = transactionsPending || transactionsPaused;
  mocks.isLoadingError = transactionsError;
  mocks.fetchStatus = transactionsPaused ? 'paused' : 'idle';
  mocks.isPeriodsError = periodsError;
  mocks.periodsFetchStatus = periodsPaused ? 'paused' : 'idle';

  const onRetryForecast = vi.fn();
  const onRetry = vi.fn();
  let cardBills: CardBills | undefined;
  if (!billsLoading && !billsError) {
    cardBills = { periodId: 'current', mode: mode as CardBills['mode'], total, bills };
  }
  const forecast = forecastError
    ? undefined
    : {
        freeBalance: {
          total: 0,
          until: NEXT_PAYMENT.date,
          confidence: 'high' as const,
          components: { accountsBalance: 0, otherIncome: 0, recurringExpense: 0, cardBills: 0 },
          nextPayment: NEXT_PAYMENT,
          committedAfter: 0,
          informedBills: null,
          events,
          previous: null,
        },
      };

  const view = () => (
    <PeriodCalendarSection
      forecast={forecast}
      forecastLoading={forecastLoading}
      forecastError={forecastError}
      onRetryForecast={onRetryForecast}
      cardBills={cardBills}
      loading={billsLoading}
      error={billsError}
      onRetry={onRetry}
    />
  );
  const { rerender } = render(view(), { wrapper });
  return { onRetryForecast, onRetry, rerender: () => rerender(view()) };
};

const cell = (name: RegExp) => screen.getByRole('button', { name });
const openDay = (name: RegExp) => {
  fireEvent.click(cell(name));
  return screen.getByRole('dialog');
};
const billList = () => screen.getByRole('list', { name: 'Faturas por vencimento' });
const row = (name: string) => screen.getByText(name).closest('li')!;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-25T15:00:00.000Z');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('PeriodCalendarSection grid', () => {
  it('opens the day with what was spent and what is due', () => {
    renderCalendar({
      rows: [expense('2027-01-04', 'Mercado', 4115)],
      bills: [bill('card', '2027-01-04')],
      events: [cardEvent('card', '2027-01-04', 19448)],
    });

    const dialog = openDay(/4 de janeiro/);

    expect(within(dialog).getByText('Mercado')).toBeInTheDocument();
    expect(within(dialog).getByText('Crédito Nubank')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Marcar como paga' })).toBeInTheDocument();
  });

  it('shows the predicted charges when the event is above the bill', () => {
    renderCalendar({
      bills: [bill('card', '2027-01-04', 19000)],
      events: [cardEvent('card', '2027-01-04', 19448)],
    });

    openDay(/4 de janeiro/);

    expect(screen.getByText('cobranças previstas no cartão')).toBeInTheDocument();
    expect(screen.getByText(/\+ R\$\s4,48/)).toBeInTheDocument();
  });

  it('keeps the bills reachable when the transactions fail', () => {
    renderCalendar({ transactionsError: true, bills: [bill('later', '2027-01-07')] });

    expect(screen.getByRole('button', { name: /tentar/i })).toBeInTheDocument();
    expect(screen.getByText('Crédito Nubank')).toBeInTheDocument();
  });

  it('shows a skeleton until the period is known', () => {
    renderCalendar({ periods: [] });

    expect(screen.getByLabelText('Carregando calendário')).toBeInTheDocument();
  });

  it.each([
    ['fails', { periodsError: true }],
    ['is paused offline', { periodsPaused: true }],
  ])('shows the error instead of the skeleton when the periods query %s', (_label, scenario) => {
    renderCalendar({
      ...scenario,
      periods: [],
      transactionsPending: true,
      bills: [bill('card', '2027-01-04')],
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar o período');
    expect(screen.queryByLabelText('Carregando calendário')).not.toBeInTheDocument();
    expect(within(billList()).getByText('Crédito Nubank')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tentar/i }));
    expect(mocks.refetchPeriods).toHaveBeenCalledTimes(1);
    expect(mocks.refetch).not.toHaveBeenCalled();
  });

  it('keeps the grid when the periods query fails but the period is already known', () => {
    renderCalendar({ periodsError: true });

    expect(cell(/25 de dezembro, hoje/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['the transactions fail', { transactionsError: true }],
    ['the transactions are paused offline', { transactionsPaused: true }],
  ])('lists the bills of the grid too when %s', (_label, scenario) => {
    renderCalendar({ ...scenario, bills: [bill('card', '2027-01-04')] });

    expect(within(billList()).getByText('Crédito Nubank')).toBeInTheDocument();
  });

  // Listar antes faria as faturas pularem da lista para as células.
  it.each([
    ['the transactions are loading', { transactionsPending: true }],
    ['the forecast is loading', { forecastLoading: true, transactionsPending: true }],
    ['the period is unknown', { periods: [] }],
  ])('holds the bill list back while %s', (_label, scenario) => {
    renderCalendar({ ...scenario, bills: [bill('card', '2027-01-04')] });

    expect(screen.getByLabelText('Carregando faturas')).toBeInTheDocument();
    expect(screen.queryByText('Crédito Nubank')).not.toBeInTheDocument();
  });

  it('asks the transactions again when the user retries', () => {
    renderCalendar({ transactionsError: true });

    fireEvent.click(screen.getByRole('button', { name: /tentar/i }));

    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });

  it('asks only the expenses between the first and the last day of the grid', () => {
    renderCalendar();

    expect(mocks.transactionsCall).toHaveBeenLastCalledWith(
      { startDate: '2026-11-30', endDate: '2027-01-10', type: 'expense' },
      { query: { enabled: true } }
    );
  });

  it('waits for the forecast before asking the transactions', () => {
    renderCalendar({ forecastLoading: true, transactionsPending: true });

    expect(mocks.transactionsCall).toHaveBeenLastCalledWith(expect.anything(), {
      query: { enabled: false },
    });
    expect(screen.getByLabelText('Carregando calendário')).toBeInTheDocument();
  });

  it('says when the future items failed and lets the user retry', () => {
    const { onRetryForecast } = renderCalendar({ forecastError: true });

    fireEvent.click(screen.getByRole('button', { name: /tentar/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('o que entra e vence');
    expect(onRetryForecast).toHaveBeenCalledTimes(1);
    expect(cell(/25 de dezembro, hoje/)).toBeInTheDocument();
  });

  it('keeps the grid when only the bills fail', () => {
    renderCalendar({ billsError: true });

    expect(cell(/25 de dezembro, hoje/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as faturas');
  });

  it('names the period and the salary day', () => {
    renderCalendar();

    expect(screen.getByText('Seu período · 05/12 a 04/01')).toBeInTheDocument();
    expect(screen.getByText('salário 05/01')).toBeInTheDocument();
  });

  it('shows the amounts of each day without cents', () => {
    renderCalendar({
      rows: [expense('2026-12-07', 'Mercado', 46000)],
      events: [cardEvent('card', '2026-12-30', 26600)],
    });

    expect(cell(/7 de dezembro, R\$\s?460,00 gastos/)).toHaveTextContent(/R\$\s?460/);
    expect(cell(/30 de dezembro, sai/)).toHaveTextContent('−266');
  });

  it('shows on the cell that today holds a pending item', () => {
    renderCalendar({ events: [cardEvent('card', '2026-12-20', 700)] });

    expect(within(cell(/25 de dezembro, hoje/)).getByText('pendente')).toBeInTheDocument();
  });

  it('adds no pending mark to a day with only upcoming items', () => {
    renderCalendar({ events: [cardEvent('card', '2026-12-30', 700)] });

    expect(cell(/30 de dezembro, sai/)).not.toHaveTextContent('pendente');
  });

  it('marks the days after the last statement of a checking account', () => {
    renderCalendar({
      accounts: [
        account('checking', at('2026-12-09')),
        account('checking', at('2026-12-07')),
        account('credit_card', at('2026-12-20')),
      ],
    });

    expect(cell(/^10 de dezembro, sem extrato/)).toBeInTheDocument();
    expect(cell(/^9 de dezembro$/)).toBeInTheDocument();
  });

  it('keeps only the spending on a past period', () => {
    renderCalendar({
      periods: [PERIOD, PAST_PERIOD],
      selectedPeriodId: 'past',
      mode: 'period',
      rows: [expense('2026-11-10', 'Mercado', 4115)],
      events: [cardEvent('card', '2026-12-30', 100)],
    });

    expect(screen.getByText('Seu período · 05/11 a 04/12')).toBeInTheDocument();
    expect(screen.queryByText(/salário/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /hoje|salário|sai / })).not.toBeInTheDocument();
    expect(cell(/10 de novembro, R\$\s?41,15 gastos/)).toBeInTheDocument();
  });

  it('keeps a faded day with a bill clickable and disables the empty one', () => {
    renderCalendar({ bills: [bill('card', '2026-12-01')] });

    expect(cell(/^2 de dezembro/)).toBeDisabled();
    const dialog = openDay(/^1 de dezembro, fatura Crédito Nubank/);
    expect(within(dialog).getByText('Crédito Nubank')).toBeInTheDocument();
  });
});

describe('PeriodCalendarSection day detail', () => {
  it('offers to mark as paid a card event without a bill row, on its original due day', () => {
    renderCalendar({ events: [cardEvent('card', '2026-12-20', 700)] });

    const dialog = openDay(/25 de dezembro, hoje/);

    expect(within(dialog).getByText('Crédito Nubank')).toBeInTheDocument();
    expect(within(dialog).getByText('20/12')).toBeInTheDocument();
    expect(within(dialog).getByText(/R\$\s7,00/)).toBeInTheDocument();
    expect(within(dialog).getByText('pendente')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Marcar como paga' }));
    expect(mocks.markPaid).toHaveBeenCalledWith({ id: 'card', data: { dueDate: '2026-12-20' } });
  });

  it.each([
    ['closes the day that asked for the payment', /30 de dezembro/, false],
    ['keeps another day open', /^8 de dezembro/, true],
  ])('%s when the answer arrives', (_label, dayOnScreen, staysOpen) => {
    renderCalendar({ events: [cardEvent('card', '2026-12-30', 700)] });
    const first = openDay(/30 de dezembro/);
    fireEvent.click(within(first).getByRole('button', { name: 'Marcar como paga' }));
    // O callback é o da linha do dia 30: é ele que responde, qualquer que seja o dia na tela.
    const [options] = mocks.markOptions.mock.lastCall!;
    fireEvent.keyDown(first, { key: 'Escape' });
    openDay(dayOnScreen);

    // Com chaves: onSuccess devolve uma promise, que tornaria o act assíncrono.
    act(() => {
      options.mutation.onSuccess(undefined, { id: 'card', data: { dueDate: '2026-12-30' } });
    });

    expect(screen.queryByRole('dialog') !== null).toBe(staysOpen);
  });

  it('matches a pending card event to the bill of its original day', () => {
    renderCalendar({
      bills: [bill('card', '2026-12-20', 700)],
      events: [cardEvent('card', '2026-12-20', 900)],
    });

    const dialog = openDay(/25 de dezembro, hoje/);

    expect(within(dialog).getAllByText('Crédito Nubank')).toHaveLength(1);
    expect(within(dialog).getByText('pendente')).toBeInTheDocument();
    expect(within(dialog).getByText('cobranças previstas no cartão')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Marcar como paga' }));
    expect(mocks.markPaid).toHaveBeenCalledWith({ id: 'card', data: { dueDate: '2026-12-20' } });
  });

  it('allows paying a bill with no total when charges are predicted on the card', () => {
    renderCalendar({
      bills: [bill('card', '2027-01-04', 0)],
      events: [cardEvent('card', '2027-01-04', 4500)],
    });

    const dialog = openDay(/4 de janeiro/);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Marcar como paga' }));
    expect(mocks.markPaid).toHaveBeenCalledWith({ id: 'card', data: { dueDate: '2027-01-04' } });
  });

  it('offers no payment on a bill with nothing to pay', () => {
    renderCalendar({ bills: [bill('card', '2027-01-04', 0)] });

    const dialog = openDay(/4 de janeiro/);

    expect(
      within(dialog).queryByRole('button', { name: 'Marcar como paga' })
    ).not.toBeInTheDocument();
  });

  it('shows the credit of the previous bill when the event is below the bill', () => {
    renderCalendar({
      bills: [bill('card', '2027-01-04', 19448)],
      events: [cardEvent('card', '2027-01-04', 15000)],
    });

    const dialog = openDay(/4 de janeiro/);

    const line = within(dialog).getByText('crédito da fatura anterior').closest('p');
    expect(line).toHaveTextContent(/− R\$\s44,48/);
    expect(screen.queryByText('cobranças previstas no cartão')).not.toBeInTheDocument();
  });

  it('shows the credit on a bill listed below the grid', () => {
    renderCalendar({
      bills: [bill('card', '2026-10-04', 19000)],
      events: [cardEvent('card', '2026-10-04', 15000)],
    });

    expect(within(billList()).getByText('crédito da fatura anterior')).toBeInTheDocument();
  });

  it('says nothing about credit when the event matches the bill or is missing', () => {
    renderCalendar({
      bills: [bill('card', '2027-01-04', 19000), bill('other', '2027-01-07', 8000)],
      events: [cardEvent('card', '2027-01-04', 19000)],
    });

    openDay(/4 de janeiro/);

    expect(screen.queryByText('crédito da fatura anterior')).not.toBeInTheDocument();
  });

  it('shows the predicted charges on a bill listed below the grid', () => {
    renderCalendar({
      bills: [bill('card', '2026-10-04', 19000)],
      events: [cardEvent('card', '2026-10-04', 19448)],
    });

    expect(within(billList()).getByText('cobranças previstas no cartão')).toBeInTheDocument();
  });

  it('lists what comes in and goes out that is not a card bill', () => {
    renderCalendar({
      events: [
        { date: at('2026-12-28'), kind: 'income', name: 'Extra', amount: 21000, accountId: null },
        {
          date: at('2026-12-28'),
          kind: 'recurring_expense',
          name: 'Aluguel',
          amount: 90000,
          accountId: 'checking',
        },
      ],
    });

    const dialog = openDay(/28 de dezembro/);

    expect(within(dialog).getByText('Extra').closest('li')).toHaveTextContent(/\+ R\$\s210,00/);
    expect(within(dialog).getByText('Aluguel').closest('li')).toHaveTextContent(/− R\$\s900,00/);
  });

  it('shows a paid bill on its due day and undoes the payment', () => {
    renderCalendar({
      bills: [bill('card', '2027-01-10', 100, { lastPaid: LAST_PAID })],
    });

    const dialog = openDay(/10 de dezembro, fatura Crédito Nubank paga/);

    expect(within(dialog).getByText(/Última paga: 10\/12/)).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Desfazer pagamento da fatura de 10/12 do Crédito Nubank',
      })
    );
    expect(mocks.unmarkPaid).toHaveBeenCalledWith({ id: 'card', dueDate: '2026-12-10' });
  });

  it('shows the same detail of the bill inside the day', () => {
    renderCalendar({ bills: [{ ...INTER, dueDate: at('2027-01-04'), projected: 20000 }] });

    const dialog = within(openDay(/4 de janeiro/));

    expect(dialog.getByText('Transporte')).toBeInTheDocument();
    expect(dialog.getByText('Outras')).toBeInTheDocument();
    expect(dialog.getByText('inclui R$ 200,00 em parcelas previstas')).toBeInTheDocument();
    expect(dialog.getByText(/Limite disponível: R\$\s3\.800,00/)).toBeInTheDocument();
  });

  it('updates the open day when the data changes', () => {
    const paid = bill('card', '2027-01-04');
    const { rerender } = renderCalendar({ bills: [paid] });
    const dialog = openDay(/4 de janeiro/);
    paid.payment = { paidAt: at('2026-12-25'), source: 'manual' };

    rerender();

    expect(within(dialog).getByRole('button', { name: 'Desfazer pagamento' })).toBeInTheDocument();
  });

  it('says when there is nothing on the day', () => {
    renderCalendar();

    expect(within(openDay(/^8 de dezembro/)).getByText('Nada neste dia.')).toBeInTheDocument();
  });

  it('gives the focus back to the day when the detail closes', async () => {
    renderCalendar();
    const day = cell(/^8 de dezembro/);
    day.focus();
    fireEvent.click(day);

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    await waitFor(() => expect(day).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('PeriodCalendarSection bills list', () => {
  const bills = [INTER, NUBANK];

  it('shows the period total and each card with its category amounts', () => {
    renderCalendar({ bills });

    expect(screen.getByText('R$ 1.000,00')).toBeInTheDocument();
    const inter = within(row('Cartão Inter'));
    expect(inter.getByText('07/01')).toBeInTheDocument();
    expect(inter.getByText('R$ 700,00')).toBeInTheDocument();
    expect(inter.getByText('Transporte')).toBeInTheDocument();
    expect(inter.getByText('R$ 400,00')).toBeInTheDocument();
  });

  it('shows whether each bill is paid', () => {
    renderCalendar({ bills });

    const inter = within(row('Cartão Inter'));
    expect(inter.queryByText(/^Paga/)).not.toBeInTheDocument();
    fireEvent.click(inter.getByRole('button', { name: 'Marcar como paga' }));
    expect(mocks.markPaid).toHaveBeenCalledWith({ id: 'inter', data: { dueDate: '2027-01-07' } });
    const nubank = within(row('Cartão Nubank'));
    expect(nubank.getByText('Paga (extrato)')).toBeInTheDocument();
    fireEvent.click(nubank.getByRole('button', { name: 'Desfazer pagamento' }));
    expect(mocks.unmarkPaid).toHaveBeenCalledWith({ id: 'nubank', dueDate: '2027-01-10' });
  });

  it('shows the available limit only for cards with a limit', () => {
    renderCalendar({ bills });

    expect(
      within(row('Cartão Inter')).getByText(/Limite disponível: R\$\s3\.800,00 de R\$\s5\.000,00/)
    ).toBeInTheDocument();
    expect(within(row('Cartão Nubank')).queryByText(/Limite disponível/)).not.toBeInTheDocument();
  });

  it('invites to register a card when there is none', () => {
    renderCalendar({ total: 0, bills: [] });

    expect(screen.getByRole('link', { name: 'Cadastre um cartão' })).toHaveAttribute(
      'href',
      '/accounts'
    );
  });

  it('shows a safe message on error and retries', () => {
    const { onRetry } = renderCalendar({ billsError: true });

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as faturas');
    fireEvent.click(screen.getByRole('button', { name: /tentar/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the informed difference as an amount without detail', () => {
    const informed = {
      ...INTER,
      total: 100000,
      informed: { amount: 100000, informedAt: INFORMED_AT },
      categories: [category('food', 'Alimentação', 30000)],
    };
    renderCalendar({ bills: [informed] });

    const card = within(row('Cartão Inter'));
    expect(card.getByText('Não detalhado')).toBeInTheDocument();
    expect(card.getByText('R$ 700,00')).toBeInTheDocument();
  });

  it('keeps the known purchases when they exceed the informed amount', () => {
    renderCalendar({
      bills: [{ ...INTER, informed: { amount: 50000, informedAt: INFORMED_AT } }],
    });

    expect(screen.queryByText('Não detalhado')).not.toBeInTheDocument();
  });

  it('tells how much of the bill is made of projected installments', () => {
    renderCalendar({ bills: [{ ...INTER, projected: 20000 }] });

    expect(
      within(row('Cartão Inter')).getByText('inclui R$ 200,00 em parcelas previstas')
    ).toBeInTheDocument();
  });

  it('says nothing about installments when there are none', () => {
    renderCalendar({ bills });

    expect(screen.queryByText(/parcelas previstas/)).not.toBeInTheDocument();
  });

  it('names the list after the open bills on the current period', () => {
    renderCalendar({ bills });

    expect(screen.getByText('Faturas abertas')).toBeInTheDocument();
    expect(screen.getByText('Total a pagar')).toBeInTheDocument();
  });

  it('keeps the period wording for a past period', () => {
    renderCalendar({
      periods: [PERIOD, PAST_PERIOD],
      selectedPeriodId: 'past',
      mode: 'period',
      bills,
    });
    expect(screen.getByText('Faturas do período')).toBeInTheDocument();
    expect(screen.getByText('Total que fecha neste período')).toBeInTheDocument();
  });

  it('shows the full due date of each bill', () => {
    renderCalendar({ bills });

    expect(screen.getByText('07/01')).toBeInTheDocument();
    expect(screen.getByText('10/01')).toBeInTheDocument();
  });

  it('shows only the due day when the period has no due date for the card', () => {
    renderCalendar({ bills: [{ ...INTER, dueDate: null, dueDay: 5 }] });

    expect(screen.getByText('dia 5')).toBeInTheDocument();
  });

  it('falls back to the period wording when the API sends neither mode nor lastPaid', () => {
    const legacy = bills.map(({ lastPaid: _lastPaid, ...item }) => item as DashboardBill);
    renderCalendar({ bills: legacy, mode: null });

    expect(screen.getByText('Faturas do período')).toBeInTheDocument();
    expect(screen.getByText('Total que fecha neste período')).toBeInTheDocument();
    expect(screen.queryByText(/Última paga:/)).not.toBeInTheDocument();
  });

  it('uses a neutral title while there is no data', () => {
    renderCalendar({ billsLoading: true });

    expect(screen.getByText('Faturas')).toBeInTheDocument();
    expect(screen.getByLabelText('Carregando faturas')).toBeInTheDocument();
  });

  it('shows the last paid bill only on the card the API sends one for', () => {
    renderCalendar({
      bills: [{ ...INTER, lastPaid: { ...LAST_PAID, dueDate: at('2026-10-05') } }, NUBANK],
    });

    expect(screen.getAllByText(/Última paga:/)).toHaveLength(1);
    const inter = within(row('Cartão Inter'));
    expect(inter.getByText(/Última paga: 05\/10/)).toBeInTheDocument();
    expect(
      inter.getByRole('button', {
        name: 'Desfazer pagamento da fatura de 05/10 do Cartão Inter',
      })
    ).toBeInTheDocument();
  });

  it('keeps the detail of a bill closed until it is opened', () => {
    renderCalendar({ bills });

    const details = screen.getByText('Transporte').closest('details')!;
    expect(details.open).toBe(false);
    fireEvent.click(screen.getByText('Cartão Inter'));
    expect(details.open).toBe(true);
  });

  it('marks the salary day, keeps the later bills in the list and tells what comes in', () => {
    renderCalendar({ bills: [bill('card', '2027-01-04'), INTER] });

    expect(within(billList()).getByText('Cartão Inter')).toBeInTheDocument();
    expect(within(billList()).queryByText('Crédito Nubank')).not.toBeInTheDocument();
    expect(cell(/5 de janeiro, salário/)).toHaveTextContent('salário');
    const dialog = within(openDay(/5 de janeiro, salário/));
    expect(dialog.getByText('Salário + horas')).toBeInTheDocument();
    expect(dialog.getByText(/\+ R\$\s5\.400,00/)).toBeInTheDocument();
  });

  it('keeps both bills of a card when the period closes it twice', () => {
    const consoleError = vi.spyOn(console, 'error');
    renderCalendar({ bills: [INTER, { ...INTER, dueDate: at('2027-02-07') }] });

    expect(screen.getByText('07/01')).toBeInTheDocument();
    expect(screen.getByText('07/02')).toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('says the total includes the bills that are in the calendar', () => {
    renderCalendar({ bills: [bill('card', '2027-01-04'), INTER] });

    expect(screen.getByText('Inclui as faturas que estão no calendário.')).toBeInTheDocument();
  });

  it.each([
    ['every bill is listed', { bills }],
    ['there is no grid', { bills: [bill('card', '2027-01-04'), INTER], transactionsError: true }],
  ])('adds no calendar caption when %s', (_label, scenario) => {
    renderCalendar(scenario);

    expect(screen.queryByText(/faturas que estão no calendário/)).not.toBeInTheDocument();
  });

  it('links to the history of the bills', () => {
    renderCalendar({ bills });

    expect(screen.getByRole('link', { name: 'Ver histórico' })).toHaveAttribute(
      'href',
      '/card-bills'
    );
  });
});
