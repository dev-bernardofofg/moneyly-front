import type { Account } from '@/api/generated/types/Account';
import type { ICheckInHeaderMockProps, ICheckInWrapperProps } from '@/types/routes-check-in.type';
import { SidebarProvider } from '@/components/ui/sidebar';
import { FN_UTILS_DATE } from '@/lib/date';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import CheckInPage from './page';

const CHECKING = '11111111-1111-1111-1111-111111111111';
const MARKET = { id: '99999999-9999-9999-9999-999999999999', name: 'Mercado' };
const RESERVE = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

const account = (overrides: Partial<Account>): Account => ({
  id: CHECKING,
  userId: 'user',
  name: 'Inter',
  type: 'checking',
  closingDay: null,
  dueDay: null,
  creditLimit: null,
  openingBalance: 0,
  openingBalanceDate: null,
  dataThrough: FN_UTILS_DATE.startOfBusinessDayISO(FN_UTILS_DATE.today()),
  lastImportFrom: null,
  lastImportThrough: null,
  lastImportDueDate: null,
  statementKey: null,
  cdiPercent: null,
  freshness: 'fresh',
  isDefault: true,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const accounts = [
  account({}),
  account({ id: RESERVE, name: 'Reserva', type: 'savings', isDefault: false, currentBalance: 1 }),
];

const mocks = vi.hoisted(() => ({
  preview: vi.fn(),
  confirm: vi.fn(),
  updateAccount: vi.fn(),
  warning: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { warning: mocks.warning } }));
vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: ICheckInHeaderMockProps) => <h1>{title}</h1>,
}));
vi.mock('@/api/generated/hooks/accounts/accounts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetAccounts: () => ({ data: { data: accounts }, isLoading: false, isError: false }),
  usePutAccountsIdOpenBill: () => ({ mutateAsync: vi.fn() }),
  usePutAccountsId: () => ({ mutateAsync: mocks.updateAccount }),
  getAccounts: async () => ({ data: accounts }),
}));
vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({ data: { data: [MARKET] } }),
  usePostCategoriesCreate: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('@/api/generated/hooks/overview/overview', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getOverviewForecast: async () => ({
    data: { freeBalance: { total: 10000, components: { accountsBalance: 20000, otherIncome: 0 } } },
  }),
}));
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostTransactionsImportPreview: () => ({ mutateAsync: mocks.preview }),
  usePostTransactionsImport: () => ({ mutateAsync: mocks.confirm }),
}));

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  mocks.preview.mockResolvedValue({
    data: {
      accountId: CHECKING,
      needsAccount: false,
      accountKey: '077:123',
      requiredAccountType: null,
      from: null,
      through: '2026-11-01T03:00:00.000Z',
      bill: null,
      items: [
        {
          externalId: 'acc:1',
          type: 'expense',
          amount: 2500,
          date: '2026-10-05T03:00:00.000Z',
          title: 'Padaria',
          status: 'new',
          duplicateOf: null,
          transferOf: null,
          savingsAccountId: null,
          suggestedCategoryId: MARKET.id,
          suggestionSource: 'rule',
          salaryOf: null,
          salarySuggested: false,
        },
      ],
    },
  });
  mocks.confirm.mockRejectedValue({ data: { error: 'Servidor indisponível' } });
  mocks.updateAccount.mockResolvedValue({ data: {} });
});

afterEach(() => {
  cleanup();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});

const renderPage = () =>
  render(<CheckInPage />, {
    wrapper: ({ children }: ICheckInWrapperProps) => (
      <QueryClientProvider client={new QueryClient()}>
        <SidebarProvider>{children}</SidebarProvider>
      </QueryClientProvider>
    ),
  });

describe('CheckInPage values typed with no file imported', () => {
  it('warns that the savings balance was not saved when the import fails', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Extratos'), {
      target: { files: [new File(['x'], 'extrato.ofx')] },
    });
    const confirmButton = await screen.findByRole('button', { name: 'Confirmar check-in' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Reserva, saldo bruto' }), {
      target: { value: '120000' },
    });

    fireEvent.click(confirmButton);

    await waitFor(() => expect(mocks.warning).toHaveBeenCalledTimes(1));
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });
});

describe('CheckInPage values typed after a partial save', () => {
  const openWithOneSaved = async () => {
    mocks.confirm.mockResolvedValueOnce({
      data: { created: 1, skipped: 0, billsPaid: 0, transfers: 0, linked: 0 },
    });
    renderPage();
    fireEvent.change(screen.getByLabelText('Extratos'), {
      target: { files: [new File(['x'], 'salvo.ofx'), new File(['x'], 'falha.ofx')] },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar check-in' }));
    await screen.findByRole('button', { name: 'Tentar de novo' });
  };

  const removeFailed = () => {
    fireEvent.keyDown(screen.getByRole('button', { name: /^Opções de/ }), { key: 'Enter' });
    fireEvent.click(screen.getByRole('menuitem', { name: /^Remover/ }));
  };

  it('warns that they were not saved when removing the last file finishes the check-in', async () => {
    await openWithOneSaved();
    fireEvent.change(screen.getByRole('textbox', { name: 'Reserva, saldo bruto' }), {
      target: { value: '120000' },
    });

    removeFailed();

    expect(await screen.findByRole('link', { name: 'Ir para o Início' })).toBeInTheDocument();
    expect(mocks.warning).toHaveBeenCalledExactlyOnceWith(
      'Os valores que você digitou não foram salvos.'
    );
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('says nothing when no value was typed', async () => {
    await openWithOneSaved();

    removeFailed();

    expect(await screen.findByRole('link', { name: 'Ir para o Início' })).toBeInTheDocument();
    expect(mocks.warning).not.toHaveBeenCalled();
  });

  it('does not warn again when a broken file is removed from the result', async () => {
    mocks.confirm.mockResolvedValueOnce({
      data: { created: 1, skipped: 0, billsPaid: 0, transfers: 0, linked: 0 },
    });
    mocks.updateAccount.mockRejectedValue({ data: { error: 'Servidor indisponível' } });
    renderPage();
    fireEvent.change(screen.getByLabelText('Extratos'), {
      target: { files: [new File(['x'], 'salvo.ofx'), new File(['x'], 'foto.png')] },
    });
    const confirmButton = await screen.findByRole('button', { name: 'Confirmar check-in' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Reserva, saldo bruto' }), {
      target: { value: '120000' },
    });
    fireEvent.click(confirmButton);
    expect(await screen.findByText('Reserva: Servidor indisponível')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Remover/ }));

    expect(screen.queryByText('foto.png')).not.toBeInTheDocument();
    expect(mocks.warning).not.toHaveBeenCalled();
  });

  it('says nothing while another file still waits', async () => {
    await openWithOneSaved();
    fireEvent.change(screen.getByLabelText('Extratos'), {
      target: { files: [new File(['x'], 'outro.ofx')] },
    });
    fireEvent.change(await screen.findByRole('textbox', { name: 'Reserva, saldo bruto' }), {
      target: { value: '120000' },
    });

    fireEvent.keyDown(screen.getByRole('button', { name: /^Opções de/ }), { key: 'Enter' });
    fireEvent.click(screen.getAllByRole('menuitem', { name: /^Remover/ })[0]!);

    expect(screen.getByRole('textbox', { name: 'Reserva, saldo bruto' })).toHaveValue('1.200,00');
    expect(mocks.warning).not.toHaveBeenCalled();
  });
});

describe('CheckInPage file size', () => {
  it('refuses a statement above the API limit without reading it', async () => {
    const file = new File(['x'], 'grande.pdf');
    Object.defineProperty(file, 'size', { value: 6_000_000 });
    renderPage();

    fireEvent.change(screen.getByLabelText('Extratos'), {
      target: { files: [file] },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('no máximo 3 MB');
    expect(mocks.preview).not.toHaveBeenCalled();
  });
});
