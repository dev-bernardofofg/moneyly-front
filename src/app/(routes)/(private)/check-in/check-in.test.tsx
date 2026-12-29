import type { Account } from '@/api/generated/types/Account';
import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type {
  ICheckInAccountsMockState,
  ICheckInCategoriesMock,
  ICheckInExternalIdRow,
  ICheckInHeaderMockProps,
  ICheckInPreviewMutateArgs,
  ICheckInPreviewResponse,
  ICheckInWrapperProps,
  ICreateCategoryMockResponse,
  ImportPreviewItem,
} from '@/types/routes-check-in.type';
import { SidebarProvider } from '@/components/ui/sidebar';
import { FN_UTILS_DATE } from '@/lib/date';
import { compileCss } from '@/test/css.util';
import type { ICompiledRule } from '@/types/app.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import path from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCheckInAction } from './check-in.action';
import CheckInPage from './page';
import { toBase64Url } from './import-statement.helpers';

const FILE_LABEL = 'Extratos';
const MERCADO = { id: '99999999-9999-9999-9999-999999999999', name: 'Mercado' };
const OUTROS = { id: '88888888-8888-8888-8888-888888888888', name: 'Outros' };
const INTER = '11111111-1111-1111-1111-111111111111';
const NUBANK = '22222222-2222-2222-2222-222222222222';
const DUPLICATE_OF = '33333333-3333-3333-3333-333333333333';

const account = (overrides: Partial<Account>): Account => ({
  id: INTER,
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

const item = (overrides: Partial<ImportPreviewItem>): ImportPreviewItem => ({
  externalId: 'acc:1',
  type: 'expense',
  amount: 2500,
  date: '2026-10-05T03:00:00.000Z',
  title: 'Padaria',
  status: 'new',
  duplicateOf: null,
  transferOf: null,
  savingsAccountId: null,
  suggestedCategoryId: MERCADO.id,
  suggestionSource: 'rule',
  salaryOf: null,
  salarySuggested: false,
  ...overrides,
});

const CATEGORIZED = item({});
const UNCATEGORIZED = item({
  externalId: 'acc:2',
  title: 'BOX CHINA',
  suggestedCategoryId: OUTROS.id,
  suggestionSource: 'fallback',
});
const DUPLICATE = item({
  externalId: 'acc:3',
  title: 'Farmácia',
  status: 'possible_duplicate',
  duplicateOf: DUPLICATE_OF,
});
const IMPORTED = item({ externalId: 'acc:4', title: 'Salário', status: 'imported' });

const previewOf = (
  items: ImportPreviewItem[],
  overrides: Partial<TransactionImportPreview> = {}
): TransactionImportPreview => ({
  accountId: INTER,
  needsAccount: false,
  accountKey: '077:123',
  requiredAccountType: null,
  from: null,
  through: '2026-11-01T03:00:00.000Z',
  bill: null,
  discardedRows: 0,
  items,
  ...overrides,
});

const NEEDS_ACCOUNT = previewOf([], {
  accountId: null,
  needsAccount: true,
  accountKey: 'nubank:9',
});

const contentOf = (name: string) =>
  toBase64Url(new TextEncoder().encode(name).buffer as ArrayBuffer);

let accounts: Account[];
let accountsState: ICheckInAccountsMockState;
let categories: ICheckInCategoriesMock | undefined;
let previewByFile: Record<string, () => Promise<ICheckInPreviewResponse>>;

const previewMutate = vi.fn(({ data }: ICheckInPreviewMutateArgs) => {
  const entry = Object.entries(previewByFile).find(([name]) => contentOf(name) === data.file);
  return entry![1]();
});
const confirmMutate = vi.fn();
const readForecast = vi.fn();
const openBillMutate = vi.fn();
const updateAccountMutate = vi.fn();
const createCategory = vi.fn();

vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: ICheckInHeaderMockProps) => <h1>{title}</h1>,
}));
vi.mock('@/api/generated/hooks/accounts/accounts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetAccounts: () => ({ data: { data: accounts }, ...accountsState }),
  usePutAccountsIdOpenBill: () => ({ mutateAsync: openBillMutate }),
  usePutAccountsId: () => ({ mutateAsync: updateAccountMutate }),
  getAccounts: async () => ({ data: accounts }),
}));
vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({ data: categories }),
}));
vi.mock('@/lib/axios-instance', () => ({ customInstance: () => createCategory() }));
vi.mock('@/api/generated/hooks/overview/overview', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getOverviewForecast: () => readForecast(),
}));
vi.mock('@/api/generated/hooks/transactions/transactions', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostTransactionsImportPreview: () => ({ mutateAsync: previewMutate }),
  usePostTransactionsImport: () => ({ mutateAsync: confirmMutate }),
}));

const renderPage = (client = new QueryClient()) =>
  render(<CheckInPage />, {
    wrapper: ({ children }: ICheckInWrapperProps) => (
      <QueryClientProvider client={client}>
        <SidebarProvider>{children}</SidebarProvider>
      </QueryClientProvider>
    ),
  });

const upload = (...names: string[]) =>
  fireEvent.change(screen.getByLabelText(FILE_LABEL), {
    target: { files: names.map((name) => new File([name], name)) },
  });

const dragOf = (...names: string[]) => {
  const files = names.map((name) => new File([name], name));
  return { dataTransfer: { types: ['Files'], items: files, files } };
};

// Só a bandeja: arquivo lido passa para a linha da conta.
const fileCard = (name: string) =>
  within(screen.getByRole('listitem', { name: `Arquivo ${name}` }));

const accountRow = (name = 'Inter') =>
  within(screen.getByRole('listitem', { name: `Conta ${name}` }));

const waitForRead = (label: string, name?: string) =>
  waitFor(() => expect(accountRow(name).getByText(label)).toBeInTheDocument());

const startImport = async () =>
  fireEvent.click(await screen.findByRole('button', { name: 'Confirmar check-in' }));

const waitForResult = () => screen.findByRole('link', { name: 'Ir para o Início' });

const queryResult = () => screen.queryByRole('link', { name: 'Ir para o Início' });

// O painel antigo ainda está na tela, inerte, enquanto sai: ausência só vale depois da troca.
const waitForSwap = () =>
  waitFor(() => expect(document.querySelector('[inert]')).not.toBeInTheDocument());

// O Radix abre o menu no pointerdown, que o fireEvent.click não dispara: Enter abre igual.
const openFileMenu = (label: string) =>
  fireEvent.keyDown(screen.getByRole('button', { name: `Opções de ${label}` }), { key: 'Enter' });

const pageTitle = (name: string) => screen.getByRole('heading', { level: 2, name });

const forecastOf = (total: number) => ({
  data: { freeBalance: { total, components: { accountsBalance: 20000, otherIncome: 0 } } },
});
const RESULT = { data: { created: 1, skipped: 0, billsPaid: 0, transfers: 0, linked: 0 } };

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  accounts = [account({})];
  accountsState = { isLoading: false, isError: false };
  categories = { data: [MERCADO, OUTROS] };
  previewByFile = {};
  previewMutate.mockClear();
  confirmMutate.mockReset();
  confirmMutate.mockResolvedValue(RESULT);
  openBillMutate.mockReset();
  openBillMutate.mockResolvedValue({ data: {} });
  updateAccountMutate.mockReset();
  updateAccountMutate.mockResolvedValue({ data: {} });
  createCategory.mockReset();
  readForecast.mockReset();
  readForecast.mockResolvedValue(forecastOf(10000));
});

afterEach(cleanup);

describe('CheckInPage', () => {
  it('arquivo inválido mostra erro e mantém os demais', async () => {
    previewByFile = {
      'ruim.ofx': () => Promise.reject({ data: { error: 'Arquivo não é um extrato OFX válido' } }),
      'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
    };
    renderPage();

    upload('ruim.ofx', 'bom.ofx');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Arquivo não é um extrato OFX válido'
    );
    await waitForRead('bom.ofx');

    await startImport();

    await waitForResult();
    expect(confirmMutate).toHaveBeenCalledTimes(1);
  });

  it('recusa formato não aceito sem chamar a API', async () => {
    previewByFile = { 'bom.pdf': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('foto.png', 'bom.pdf');

    expect(await screen.findByRole('alert')).toHaveTextContent('Envie um arquivo .ofx ou .pdf');
    await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(1));
  });

  it('lê os arquivos um por vez', async () => {
    let finishFirst: (value: ICheckInPreviewResponse) => void = () => {};
    previewByFile = {
      'a.ofx': () => new Promise((resolve) => (finishFirst = resolve)),
      'b.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
    };
    renderPage();

    upload('a.ofx', 'b.ofx');

    await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(1));
    finishFirst({ data: previewOf([CATEGORIZED]) });
    await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(2));
  });

  it('conta nova pergunta conta e repete preview', async () => {
    accounts = [
      account({}),
      account({ id: NUBANK, name: 'Nubank', isDefault: false }),
      account({ id: 'inativa', name: 'Antiga', isDefault: false, isActive: false }),
    ];
    previewByFile = {
      'novo.ofx': vi
        .fn()
        .mockResolvedValueOnce({ data: NEEDS_ACCOUNT })
        .mockResolvedValueOnce({ data: previewOf([CATEGORIZED], { accountId: NUBANK }) }),
    };
    renderPage();

    upload('novo.ofx');

    const choice = await screen.findByRole('button', { name: 'Nubank' });
    await waitForSwap();
    expect(screen.queryByRole('button', { name: 'Confirmar check-in' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Antiga' })).not.toBeInTheDocument();
    fireEvent.click(choice);

    await waitForRead('novo.ofx', 'Nubank');
    expect(previewMutate.mock.calls[0]![0].data).not.toHaveProperty('accountId', NUBANK);
    expect(previewMutate.mock.calls[1]![0].data).toMatchObject({
      file: contentOf('novo.ofx'),
      accountId: NUBANK,
    });

    await startImport();

    await waitForResult();
    expect(confirmMutate.mock.calls[0]![0].data).toMatchObject({
      accountId: NUBANK,
      accountKey: '077:123',
      through: '2026-11-01T03:00:00.000Z',
    });
  });

  it('conta desconhecida não trava os demais arquivos', async () => {
    previewByFile = {
      'novo.ofx': async () => ({ data: NEEDS_ACCOUNT }),
      'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
    };
    renderPage();

    upload('novo.ofx', 'bom.ofx');
    await waitForRead('bom.ofx');

    await startImport();

    await waitForRead('✓ salvo');
    // Some só quando a gravação termina e o painel troca.
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Confirmar check-in' })).not.toBeInTheDocument()
    );
    expect(fileCard('novo.ofx').getByRole('button', { name: 'Inter' })).toBeInTheDocument();
    expect(queryResult()).not.toBeInTheDocument();

    fireEvent.click(fileCard('novo.ofx').getByRole('button', { name: 'Remover novo.ofx' }));

    expect(await waitForResult()).toBeInTheDocument();
  });

  it('mesma conta em dois arquivos segue independente', async () => {
    previewByFile = {
      'a.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      'b.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
    };
    renderPage();

    upload('a.ofx', 'b.ofx');
    await waitForRead('2 arquivos');
    await startImport();

    await waitForResult();
    expect(confirmMutate).toHaveBeenCalledTimes(2);
  });

  it('revisa só as exceções e confirma o restante sem revisão', async () => {
    previewByFile = {
      'extrato.ofx': async () => ({
        data: previewOf([CATEGORIZED, UNCATEGORIZED, DUPLICATE, IMPORTED]),
      }),
    };
    renderPage();

    upload('extrato.ofx');

    expect(await screen.findByText('BOX CHINA')).toBeInTheDocument();
    expect(screen.getByText('Farmácia')).toBeInTheDocument();
    expect(screen.queryByText('Padaria')).not.toBeInTheDocument();
    expect(screen.queryByText('Salário')).not.toBeInTheDocument();
    expect(accountRow().getByText('3 lançamentos')).toBeInTheDocument();
    expect(accountRow().getByText('1 já estava aqui')).toBeInTheDocument();

    await startImport();

    await waitForResult();
    const { items } = confirmMutate.mock.calls[0]![0].data;
    expect(items.map((row: ICheckInExternalIdRow) => row.externalId)).toEqual([
      'acc:1',
      'acc:2',
      'acc:3',
    ]);
    expect(items[1]).toMatchObject({ categoryId: OUTROS.id });
    expect(items[2]).toMatchObject({ duplicateOf: DUPLICATE_OF });
  });

  it('mantém a linha visível depois de escolher a categoria', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');

    const picker = await screen.findByRole('button', { name: 'Categoria de BOX CHINA: Escolher' });
    fireEvent.keyDown(picker, { key: 'Enter' });
    fireEvent.click(screen.getByRole('menuitemradio', { name: MERCADO.name }));

    expect(await screen.findByText('BOX CHINA')).toBeInTheDocument();
    await startImport();

    await waitForResult();
    expect(confirmMutate.mock.calls[0]![0].data.items[0]).toMatchObject({ categoryId: MERCADO.id });
  });

  it('possível duplicada pode virar novo lançamento', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([DUPLICATE]) }) };
    renderPage();

    upload('extrato.ofx');

    expect(await screen.findByRole('radio', { name: 'É o mesmo' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'É outro' }));
    expect(
      screen.getByRole('button', { name: 'Categoria de Farmácia: Mercado' })
    ).toBeInTheDocument();

    await startImport();

    await waitForResult();
    const [row] = confirmMutate.mock.calls[0]![0].data.items;
    expect(row).toMatchObject({ categoryId: MERCADO.id });
    expect(row).not.toHaveProperty('duplicateOf');
  });

  it('não bloqueia arquivo sem nada novo', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([IMPORTED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');

    await startImport();

    await waitForResult();
    expect(confirmMutate.mock.calls[0]![0].data).toMatchObject({ items: [], billPayments: [] });
  });

  it('mostra vencimento e total da fatura na linha da conta', async () => {
    previewByFile = {
      'fatura.pdf': async () => ({
        data: previewOf([CATEGORIZED], {
          bill: { dueDate: '2026-11-10T03:00:00.000Z', total: 99900 },
        }),
      }),
    };
    renderPage();

    upload('fatura.pdf');

    expect(await screen.findByText(/^venc\. 10\/11 · total R\$\s999,00$/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Faltam R\$\s974,00/);
    expect(accountRow().getByText(/lido R\$\s25,00 · fatura R\$\s999,00/)).toBeInTheDocument();
  });

  it('says how many rows of the file were left out', async () => {
    previewByFile = {
      'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED], { discardedRows: 2 }) }),
    };
    renderPage();

    upload('extrato.ofx');

    expect(
      await screen.findByText('2 linhas do arquivo ficaram de fora por valor ou data inválidos.')
    ).toBeInTheDocument();
  });

  it('does not warn when a refund brings the bill to its total', async () => {
    const items = [
      item({ externalId: 'bill:1', amount: 50000 }),
      item({ externalId: 'bill:2', type: 'income', amount: 50000 }),
      item({ externalId: 'bill:3', amount: 1234 }),
      item({ externalId: 'bill:4', type: 'income', amount: 5000, status: 'bill_payment' }),
    ];
    previewByFile = {
      'fatura.pdf': async () => ({
        data: previewOf(items, { bill: { dueDate: '2026-11-10T03:00:00.000Z', total: 1234 } }),
      }),
    };
    renderPage();

    upload('fatura.pdf');

    await screen.findByText(/^venc\. 10\/11 · total R\$\s12,34$/);
    expect(screen.queryByText(/Faltam|Sobram/)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('lets the account of a recognized file be changed before importing', async () => {
    accounts = [account({}), account({ id: NUBANK, name: 'Nubank', isDefault: false })];
    previewByFile = {
      'extrato.ofx': vi
        .fn()
        .mockResolvedValueOnce({ data: previewOf([CATEGORIZED]) })
        .mockResolvedValueOnce({ data: previewOf([CATEGORIZED], { accountId: NUBANK }) }),
    };
    renderPage();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');

    openFileMenu('extrato.ofx');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para Nubank' }));

    await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(2));
    expect(previewMutate.mock.calls[1]![0].data).toMatchObject({ accountId: NUBANK });
    await waitForRead('extrato.ofx', 'Nubank');

    await startImport();

    await waitForResult();
    expect(confirmMutate.mock.calls[0]![0].data).toMatchObject({ accountId: NUBANK });
  });

  it('offers no account change when only one account fits', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');

    openFileMenu('extrato.ofx');
    expect(screen.getAllByRole('menuitem')).toEqual([
      screen.getByRole('menuitem', { name: 'Remover arquivo' }),
    ]);
  });

  it('falha ao confirmar mantém revisão do arquivo', async () => {
    confirmMutate.mockRejectedValueOnce({ data: { error: 'Servidor indisponível' } });
    previewByFile = {
      'falha.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }),
      'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
    };
    renderPage();

    upload('falha.ofx', 'bom.ofx');
    await waitForRead('2 arquivos');
    await startImport();

    expect(await screen.findByRole('alert')).toHaveTextContent('Servidor indisponível');
    await waitForRead('bom.ofx: ✓ salvo');
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    await waitForSwap();
    expect(screen.getByText('BOX CHINA')).toBeInTheDocument();
    expect(queryResult()).not.toBeInTheDocument();

    fireEvent.click(retry);

    expect(await waitForResult()).toBeInTheDocument();
    expect(confirmMutate).toHaveBeenCalledTimes(3);
  });

  it('tela final mostra Saldo Livre antes e depois', async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    readForecast.mockResolvedValueOnce(forecastOf(10000)).mockResolvedValueOnce(forecastOf(7500));
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage(client);

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');
    await startImport();

    await waitForResult();
    expect(screen.getByText(/^antes R\$\s100,00$/)).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s75,00$/)).toBeInTheDocument();
    expect(screen.getByText(/1 transação importada/)).toBeInTheDocument();

    const invalidated = invalidate.mock.calls.map(([filters]) => filters?.queryKey?.[0]);
    expect(invalidated).toEqual(
      expect.arrayContaining([
        '/overview/forecast',
        '/overview/dashboard',
        '/accounts/',
        '/transactions/',
        '/overview/insights',
        '/user/financial-periods',
        '/overview/card-bills/history',
        '/overview/money-flow',
        '/transfers/',
        // Importar liga pagamentos às recorrentes e muda o que se repete.
        '/recurring-transactions/',
        '/recurring-transactions/suggestions',
      ])
    );
  });

  it('guarda a cobertura de antes e a leitura do Saldo Livre depois', async () => {
    accounts = [account({ dataThrough: '2026-09-30T03:00:00.000Z' })];
    readForecast.mockResolvedValueOnce(forecastOf(10000)).mockResolvedValueOnce(forecastOf(7500));
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    const client = new QueryClient();
    const { result, rerender } = renderHook(useCheckInAction, {
      wrapper: ({ children }: ICheckInWrapperProps) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    await act(() => result.current.addFiles([new File(['extrato.ofx'], 'extrato.ofx')]));
    expect(result.current.files[0]!.coveredBefore).toBe('2026-09-30');

    // A conta avança: confirmar não recalcula a cobertura guardada.
    accounts = [account({ dataThrough: '2026-11-01T03:00:00.000Z' })];
    rerender();
    await act(() => result.current.confirmAll());

    expect(result.current.files[0]!.coveredBefore).toBe('2026-09-30');
    expect(result.current.balance).toEqual({
      before: 10000,
      after: { total: 7500, fill: 0.375 },
    });
  });

  it('lê o saldo antes da primeira confirmação', async () => {
    const order: string[] = [];
    readForecast.mockImplementation(async () => {
      order.push('forecast');
      return forecastOf(10000);
    });
    confirmMutate.mockImplementation(async () => {
      order.push('confirm');
      return RESULT;
    });
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');
    await startImport();

    await waitForResult();
    expect(order).toEqual(['forecast', 'confirm', 'forecast']);
  });

  it('sem o valor anterior mostra só o depois', async () => {
    readForecast.mockRejectedValueOnce(new Error('offline'));
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');
    await startImport();

    await waitForResult();
    expect(screen.getByText(/^R\$\s100,00$/)).toBeInTheDocument();
    expect(screen.queryByText(/^antes/)).not.toBeInTheDocument();
  });

  const finishCheckIn = async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    const view = renderPage();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');
    await startImport();
    await waitForResult();

    return view;
  };

  it('tela final leva o foco para o título', async () => {
    await finishCheckIn();

    expect(pageTitle('Check-in concluído')).toHaveFocus();
  });

  it('tela final anuncia os valores no live region', async () => {
    readForecast.mockResolvedValueOnce(forecastOf(10000)).mockResolvedValueOnce(forecastOf(7500));

    const { container } = await finishCheckIn();

    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toHaveTextContent(/Check-in concluído/);
    expect(live).toHaveTextContent(/Saldo Livre antes R\$\s100,00/);
    expect(live).toHaveTextContent(/depois R\$\s75,00/);
  });

  it('live region avisa quando o saldo não pôde ser atualizado', async () => {
    readForecast.mockResolvedValueOnce(forecastOf(10000)).mockRejectedValueOnce(new Error('off'));

    const { container } = await finishCheckIn();

    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
      /não foi possível atualizar o Saldo Livre/
    );
  });

  it('tela final usa cores que passam no contraste', async () => {
    await finishCheckIn();

    expect(screen.getByText('Saldo Livre')).toHaveClass('text-muted-foreground');
  });

  it('exceção mostra o valor com a cor de texto do tema', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');

    const exceptions = within(await screen.findByRole('list', { name: 'Exceções' }));
    expect(exceptions.getByText(/− R\$\s25,00/)).toHaveClass('text-expense-strong');
  });

  it('enquanto lê, o foco fica no título e novos arquivos são ignorados', async () => {
    let finishPreview: (value: ICheckInPreviewResponse) => void = () => {};
    previewByFile = {
      'lento.ofx': () =>
        new Promise((resolve) => {
          finishPreview = resolve;
        }),
    };
    renderPage();
    const input = screen.getByLabelText(FILE_LABEL);
    const openPicker = vi.spyOn(input, 'click');

    const pick = screen.getByRole('button', { name: 'Escolher arquivos' });
    pick.focus();
    fireEvent.click(pick);
    expect(openPicker).toHaveBeenCalledTimes(1);
    upload('lento.ofx');
    await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(1));

    expect(pageTitle('Tudo em dia')).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Escolher arquivos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Outro arquivo' })).not.toBeInTheDocument();

    upload('outro.ofx');
    expect(screen.queryByRole('listitem', { name: 'Arquivo outro.ofx' })).not.toBeInTheDocument();

    finishPreview({ data: previewOf([CATEGORIZED]) });
    fireEvent.click(await screen.findByRole('button', { name: '+ Outro arquivo' }));
    expect(openPicker).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText(FILE_LABEL)).toBe(input);
  });

  it('mostra a situação de cada conta e o link para corrigir saldo', () => {
    accounts = [
      account({}),
      account({ id: NUBANK, name: 'Nubank', dataThrough: null, freshness: 'empty' }),
      account({ id: 'inativa', name: 'Antiga', isActive: false }),
    ];
    renderPage();

    expect(pageTitle('Falta 1 conta')).toBeInTheDocument();
    expect(accountRow('Inter').getByText('em dia')).toBeInTheDocument();
    expect(accountRow('Nubank').getByText('nunca enviado')).toBeInTheDocument();
    expect(screen.queryByText(/Antiga/)).not.toBeInTheDocument();
    expect(accountRow('Nubank').getByRole('link', { name: 'Nubank' })).toHaveAttribute(
      'href',
      '/accounts'
    );
  });

  it('mostra até onde foi o último arquivo de cada conta', () => {
    accounts = [
      account({
        dataThrough: '2026-11-14T03:00:00.000Z',
        lastImportFrom: '2026-10-10T03:00:00.000Z',
        lastImportThrough: '2026-11-14T03:00:00.000Z',
      }),
      account({
        id: NUBANK,
        name: 'Nubank',
        type: 'credit_card',
        lastImportThrough: '2026-11-03T03:00:00.000Z',
        lastImportDueDate: '2026-11-10T03:00:00.000Z',
      }),
    ];
    renderPage();

    expect(accountRow('Inter').getByText('último extrato até 14/11')).toBeInTheDocument();
    expect(accountRow('Nubank').getByText('última fatura venc. 10/11')).toBeInTheDocument();
  });

  it('sem conta ativa aponta para /accounts', () => {
    accounts = [account({ isActive: false })];
    renderPage();

    expect(screen.queryByLabelText(FILE_LABEL)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cadastrar conta' })).toHaveAttribute(
      'href',
      '/accounts'
    );
  });

  it('anuncia mudanças de status', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }) };
    const { container } = renderPage();

    upload('extrato.ofx');

    await waitFor(() =>
      expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Para revisar: 1')
    );
  });

  describe('erro com corpo que não é objeto', () => {
    const BAD_GATEWAY = { status: 502, message: 'Erro inesperado', data: '<html>502</html>' };

    it('na prévia não trava o lote', async () => {
      previewByFile = {
        'ruim.ofx': () => Promise.reject(BAD_GATEWAY),
        'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      };
      renderPage();

      upload('ruim.ofx', 'bom.ofx');

      expect(await screen.findByRole('alert')).toHaveTextContent('Erro inesperado');
      await waitForRead('bom.ofx');
    });

    it('na confirmação não trava o lote', async () => {
      confirmMutate.mockRejectedValueOnce(BAD_GATEWAY);
      previewByFile = {
        'ruim.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
        'bom.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
      };
      renderPage();

      upload('ruim.ofx', 'bom.ofx');
      await waitForRead('2 arquivos');
      await startImport();

      expect(await screen.findByRole('alert')).toHaveTextContent('Erro inesperado');
      await waitForRead('bom.ofx: ✓ salvo');
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled();
    });
  });

  describe('prévia renovada antes de confirmar', () => {
    const OTHER_SIDE = { transactionId: 'outra-ponta', accountId: INTER };
    const asTransfer = (row: ImportPreviewItem): ImportPreviewItem => ({
      ...row,
      status: 'transfer',
      transferOf: OTHER_SIDE,
    });

    it('transferência entre arquivos do mesmo lote é detectada', async () => {
      const incoming = item({ externalId: 'nu:1', type: 'income', title: 'PIX Inter' });
      previewByFile = {
        'inter.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
        'nubank.ofx': vi
          .fn()
          .mockResolvedValueOnce({ data: previewOf([incoming], { accountId: NUBANK }) })
          .mockResolvedValue({ data: previewOf([asTransfer(incoming)], { accountId: NUBANK }) }),
      };
      accounts = [account({}), account({ id: NUBANK, name: 'Nubank', isDefault: false })];
      renderPage();

      upload('inter.ofx', 'nubank.ofx');
      await waitForRead('nubank.ofx', 'Nubank');
      await startImport();

      const choice = await screen.findByRole('radio', { name: 'Transferência' });
      expect(choice).not.toBeChecked();
      expect(confirmMutate).toHaveBeenCalledTimes(1);
      fireEvent.click(choice);
      await startImport();

      await waitForResult();
      const refreshed = previewMutate.mock.calls[2]![0].data;
      expect(refreshed).toEqual({ file: contentOf('nubank.ofx'), accountId: NUBANK });
      const [row] = confirmMutate.mock.calls[1]![0].data.items;
      expect(row).toMatchObject({ transferOf: OTHER_SIDE.transactionId });
      expect(row).not.toHaveProperty('categoryId');
      // Aceitar apagou a saída que o arquivo do Inter tinha acabado de gravar.
      expect(screen.getByText('Nenhum gasto novo')).toBeInTheDocument();
    });

    it('transferência sugerida entra como lançamento comum se o usuário não escolher', async () => {
      const row = asTransfer(item({ externalId: 'acc:8', title: 'Conta de luz' }));
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([row]) }) };
      renderPage();

      upload('extrato.ofx');
      await screen.findByRole('list', { name: 'Exceções' });
      for (const option of screen.getAllByRole('radio')) expect(option).not.toBeChecked();
      await startImport();

      await waitForResult();
      const [sent] = confirmMutate.mock.calls[0]![0].data.items;
      expect(sent).toMatchObject({ categoryId: MERCADO.id });
      expect(sent).not.toHaveProperty('transferOf');
    });

    const SALARY_OF = {
      recurringTransactionId: 'recorrencia',
      occurrenceDate: '2026-10-05T03:00:00.000Z',
      periodStart: '2026-10-05T03:00:00.000Z',
      periodEnd: '2026-11-05T03:00:00.000Z',
    };

    it('salário marcado na transferência recusada sobrevive à prévia refeita', async () => {
      const incoming = item({
        externalId: 'nu:2',
        type: 'income',
        title: 'PIX Empresa',
        salaryOf: SALARY_OF,
      });
      previewByFile = {
        'inter.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
        'nubank.ofx': async () => ({
          data: previewOf([asTransfer(incoming)], { accountId: NUBANK }),
        }),
      };
      accounts = [account({}), account({ id: NUBANK, name: 'Nubank', isDefault: false })];
      renderPage();

      upload('inter.ofx', 'nubank.ofx');
      const exceptions = within(await screen.findByRole('list', { name: 'Exceções' }));
      fireEvent.click(exceptions.getByRole('radio', { name: 'É entrada' }));
      const salary = exceptions.getByRole('checkbox', { name: /^Conta como salário/ });
      expect(salary).not.toBeChecked();
      fireEvent.click(salary);
      await startImport();

      await waitForResult();
      expect(previewMutate).toHaveBeenCalledTimes(3);
      const [sent] = confirmMutate.mock.calls[1]![0].data.items;
      expect(sent).toMatchObject({ recurringTransactionId: 'recorrencia' });
      expect(sent).not.toHaveProperty('transferOf');
    });

    it('linha nova que vira transferência na prévia refeita volta à revisão com o salário', async () => {
      const incoming = item({
        externalId: 'nu:3',
        type: 'income',
        title: 'PIX Empresa',
        salaryOf: SALARY_OF,
        salarySuggested: true,
      });
      previewByFile = {
        'inter.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
        'nubank.ofx': vi
          .fn()
          .mockResolvedValueOnce({ data: previewOf([incoming], { accountId: NUBANK }) })
          .mockResolvedValue({
            data: previewOf([asTransfer({ ...incoming, salarySuggested: false })], {
              accountId: NUBANK,
            }),
          }),
      };
      accounts = [account({}), account({ id: NUBANK, name: 'Nubank', isDefault: false })];
      renderPage();

      upload('inter.ofx', 'nubank.ofx');
      await waitForRead('nubank.ofx', 'Nubank');
      await startImport();

      const refuse = await screen.findByRole('radio', { name: 'É entrada' });
      expect(refuse).not.toBeChecked();
      fireEvent.click(refuse);
      expect(
        screen.getByRole('checkbox', { name: 'Conta como salário: PIX Empresa' })
      ).toBeChecked();
      expect(confirmMutate).toHaveBeenCalledTimes(1);
      await startImport();

      await waitForResult();
      const [sent] = confirmMutate.mock.calls[1]![0].data.items;
      expect(sent).toMatchObject({ recurringTransactionId: 'recorrencia' });
      expect(sent).not.toHaveProperty('transferOf');
    });

    it('escolher transferência esconde a caixa e não grava salário', async () => {
      const incoming = item({ externalId: 'acc:9', type: 'income', salaryOf: SALARY_OF });
      previewByFile = {
        'extrato.ofx': async () => ({ data: previewOf([asTransfer(incoming)]) }),
      };
      renderPage();

      upload('extrato.ofx');
      fireEvent.click(await screen.findByRole('radio', { name: 'É entrada' }));
      fireEvent.click(screen.getByRole('checkbox', { name: /^Conta como salário/ }));
      fireEvent.click(screen.getByRole('radio', { name: 'Transferência' }));
      expect(
        screen.queryByRole('checkbox', { name: /^Conta como salário/ })
      ).not.toBeInTheDocument();
      await startImport();

      await waitForResult();
      const [sent] = confirmMutate.mock.calls[0]![0].data.items;
      expect(sent).toMatchObject({ transferOf: OTHER_SIDE.transactionId });
      expect(sent).not.toHaveProperty('recurringTransactionId');
    });

    it('o primeiro arquivo do lote não repete a prévia', async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      renderPage();

      upload('extrato.ofx');
      await waitForRead('extrato.ofx');
      await startImport();

      await waitForResult();
      expect(previewMutate).toHaveBeenCalledTimes(1);
    });

    it('nova tentativa repete a prévia e não envia transferOf vencido', async () => {
      confirmMutate.mockRejectedValueOnce({ data: { error: 'Falha parcial' } });
      const transfer = asTransfer(item({ externalId: 'acc:7', title: 'PIX Nubank' }));
      previewByFile = {
        'extrato.ofx': vi
          .fn()
          .mockResolvedValueOnce({ data: previewOf([transfer]) })
          .mockResolvedValue({ data: previewOf([{ ...transfer, status: 'imported' }]) }),
      };
      renderPage();

      upload('extrato.ofx');
      fireEvent.click(await screen.findByRole('radio', { name: 'Transferência' }));
      await startImport();

      fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

      await waitForResult();
      expect(previewMutate).toHaveBeenCalledTimes(2);
      expect(previewMutate.mock.calls[1]![0].data).toEqual({
        file: contentOf('extrato.ofx'),
        accountId: INTER,
      });
      expect(confirmMutate.mock.calls[0]![0].data.items).toHaveLength(1);
      expect(confirmMutate.mock.calls[1]![0].data.items).toEqual([]);
    });

    it('falha ao repetir a prévia mantém a revisão e segue os demais', async () => {
      previewByFile = {
        'a.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
        'b.ofx': vi
          .fn()
          .mockResolvedValueOnce({ data: previewOf([UNCATEGORIZED]) })
          .mockRejectedValueOnce({ data: { error: 'Prévia indisponível' } })
          .mockResolvedValue({ data: previewOf([UNCATEGORIZED]) }),
        'c.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:8' })]) }),
      };
      renderPage();

      upload('a.ofx', 'b.ofx', 'c.ofx');
      await waitForRead('3 arquivos');
      await startImport();

      expect(await screen.findByRole('alert')).toHaveTextContent('Prévia indisponível');
      await waitForRead('c.ofx: ✓ salvo');
      expect(screen.getByText('BOX CHINA')).toBeInTheDocument();
      expect(confirmMutate).toHaveBeenCalledTimes(2);

      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

      await waitForResult();
      expect(confirmMutate).toHaveBeenCalledTimes(3);
    });

    it('nova exceção volta para revisão sem parar os demais', async () => {
      const row = item({ externalId: 'acc:7', title: 'Mercadinho' });
      const duplicate = {
        ...row,
        status: 'possible_duplicate' as const,
        duplicateOf: DUPLICATE_OF,
      };
      previewByFile = {
        'a.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
        'b.ofx': vi
          .fn()
          .mockResolvedValueOnce({ data: previewOf([row]) })
          .mockResolvedValue({ data: previewOf([duplicate]) }),
        'c.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:8' })]) }),
      };
      renderPage();

      upload('a.ofx', 'b.ofx', 'c.ofx');
      await waitForRead('3 arquivos');
      await startImport();

      await waitForRead('c.ofx: ✓ salvo');
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'b.ofx: Apareceram novas exceções'
      );
      expect(await screen.findByText('Mercadinho')).toBeInTheDocument();
      await waitForSwap();
      expect(confirmMutate).toHaveBeenCalledTimes(2);
      expect(queryResult()).not.toBeInTheDocument();

      await startImport();

      await waitForResult();
      expect(confirmMutate).toHaveBeenCalledTimes(3);
      expect(confirmMutate.mock.calls[2]![0].data.items[0]).toMatchObject({
        duplicateOf: DUPLICATE_OF,
      });
    });
  });

  describe('arrastar', () => {
    const readingPage = async () => {
      let finish: (value: ICheckInPreviewResponse) => void = () => {};
      previewByFile = {
        'lento.ofx': () => new Promise((resolve) => (finish = resolve)),
      };
      renderPage();
      upload('lento.ofx');
      await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(1));
      return () => finish({ data: previewOf([CATEGORIZED]) });
    };

    it('soltar dois arquivos em qualquer ponto lê os dois, um por vez', async () => {
      let finishFirst: (value: ICheckInPreviewResponse) => void = () => {};
      previewByFile = {
        'a.ofx': () => new Promise((resolve) => (finishFirst = resolve)),
        'b.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
      };
      renderPage();

      fireEvent.dragEnter(window, dragOf('a.ofx', 'b.ofx'));
      expect(screen.getByRole('status')).toHaveTextContent('Solte em qualquer lugar2 arquivos');
      fireEvent.drop(window, dragOf('a.ofx', 'b.ofx'));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();

      await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(1));
      expect(fileCard('a.ofx').getByText('lendo...')).toBeInTheDocument();
      expect(fileCard('b.ofx').getByText('na fila')).toBeInTheDocument();
      finishFirst({ data: previewOf([CATEGORIZED]) });
      await waitForRead('2 arquivos');
      expect(previewMutate).toHaveBeenCalledTimes(2);
    });

    it('soltar durante a leitura não chama a prévia', async () => {
      const finish = await readingPage();

      fireEvent.dragEnter(window, dragOf('outro.ofx'));
      expect(screen.getByRole('status')).toHaveTextContent(/^Espere terminar de ler$/);
      fireEvent.drop(window, dragOf('outro.ofx'));
      finish();

      await waitForRead('lento.ofx');
      expect(previewMutate).toHaveBeenCalledTimes(1);
    });

    it('soltar durante a gravação não chama a prévia', async () => {
      let finishConfirm: (value: typeof RESULT) => void = () => {};
      confirmMutate.mockReturnValue(new Promise((resolve) => (finishConfirm = resolve)));
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      renderPage();
      upload('extrato.ofx');
      await startImport();
      await waitFor(() => expect(confirmMutate).toHaveBeenCalledTimes(1));

      fireEvent.dragEnter(window, dragOf('outro.ofx'));
      expect(screen.getByRole('status')).toHaveTextContent(/^Espere terminar de salvar$/);
      fireEvent.drop(window, dragOf('outro.ofx'));
      expect(screen.getByRole('button', { name: '+ Outro arquivo' })).toBeDisabled();
      finishConfirm(RESULT);

      await waitForResult();
      expect(previewMutate).toHaveBeenCalledTimes(1);
    });

    it('no resultado nada é desenhado nem lido', async () => {
      await finishCheckIn();

      fireEvent.dragEnter(window, dragOf('outro.ofx'));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      fireEvent.drop(window, dragOf('outro.ofx'));

      expect(previewMutate).toHaveBeenCalledTimes(1);
    });

    it.each([
      { name: 'sem conta ativa', isActive: false, isLoading: false, isError: false },
      { name: 'com as contas carregando', isActive: true, isLoading: true, isError: false },
      { name: 'com erro ao carregar as contas', isActive: true, isLoading: false, isError: true },
    ])('$name nada é desenhado nem lido', ({ isActive, isLoading, isError }) => {
      accounts = [account({ isActive })];
      accountsState = { isLoading, isError };
      renderPage();

      fireEvent.dragEnter(window, dragOf('outro.ofx'));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      fireEvent.drop(window, dragOf('outro.ofx'));

      expect(previewMutate).not.toHaveBeenCalled();
    });
  });

  it('depois de confirmar, a conta já avançada segue com o trecho verde', async () => {
    const today = FN_UTILS_DATE.today();
    const instantOf = (days: number) =>
      FN_UTILS_DATE.startOfBusinessDayISO(FN_UTILS_DATE.addDays(today, days));
    accounts = [account({ dataThrough: instantOf(-10) })];
    confirmMutate.mockImplementation(async () => {
      accounts = [account({ dataThrough: instantOf(0) })];
      return RESULT;
    });
    previewByFile = {
      'extrato.ofx': async () => ({
        data: previewOf([CATEGORIZED], { from: instantOf(-9), through: instantOf(0) }),
      }),
    };
    renderPage();
    const filled = () =>
      screen
        .getByRole('listitem', { name: 'Conta Inter' })
        .querySelector<HTMLElement>('[data-filled="true"]');
    expect(filled()).toBeNull();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');
    const { left, width } = filled()!.style;
    await startImport();
    await waitForResult();

    expect(filled()!.style).toMatchObject({ left, width });
  });

  it('um salvo e um com falha: tentar de novo repete a prévia só do que falta', async () => {
    confirmMutate.mockResolvedValueOnce(RESULT).mockRejectedValueOnce({
      data: { error: 'Servidor indisponível' },
    });
    previewByFile = {
      'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      'falha.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
    };
    renderPage();

    upload('bom.ofx', 'falha.ofx');
    expect(await screen.findByText('Lidos em 2 arquivos')).toBeInTheDocument();
    await startImport();

    expect(await screen.findByText('Ainda não salvo')).toBeInTheDocument();
    expect(screen.getByText('1 lançamento', { selector: 'section p' })).toBeInTheDocument();
    previewMutate.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    await waitForResult();
    expect(previewMutate.mock.calls.map(([{ data }]) => data.file)).toEqual([
      contentOf('falha.ofx'),
    ]);
  });

  it('o resumo não muda enquanto grava', async () => {
    let finishConfirm: (value: typeof RESULT) => void = () => {};
    confirmMutate
      .mockResolvedValueOnce(RESULT)
      .mockReturnValueOnce(new Promise((resolve) => (finishConfirm = resolve)));
    previewByFile = {
      'a.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }),
      'b.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
    };
    renderPage();

    upload('a.ofx', 'b.ofx');
    await startImport();
    await waitForRead('a.ofx: ✓ salvo');

    expect(screen.getByText('Lidos em 2 arquivos')).toBeInTheDocument();
    expect(screen.getByText('BOX CHINA')).toBeInTheDocument();
    finishConfirm(RESULT);
    await waitForResult();
  });

  describe('categoria nova', () => {
    const PRESENTES = { id: '12121212-1212-1212-1212-121212121212', name: 'Presentes' };
    const confirmButton = () => screen.getByRole('button', { name: 'Confirmar check-in' });

    const typeNewCategory = async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }) };
      renderPage();
      upload('extrato.ofx');
      fireEvent.keyDown(await screen.findByRole('button', { name: /^Categoria de BOX CHINA/ }), {
        key: 'Enter',
      });
      fireEvent.click(screen.getByRole('menuitem', { name: '+ Nova categoria' }));
      const name = screen.getByRole('textbox', { name: 'Nova categoria para BOX CHINA' });
      fireEvent.change(name, { target: { value: PRESENTES.name } });
      return name;
    };

    it('confirmar espera a categoria que está sendo criada e grava com ela', async () => {
      let finish: (value: ICreateCategoryMockResponse) => void = () => {};
      createCategory.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      await typeNewCategory();

      fireEvent.click(screen.getByRole('button', { name: 'Criar' }));
      // Antes de a tela desabilitar o botão.
      fireEvent.click(confirmButton());
      await waitFor(() => expect(confirmButton()).toBeDisabled());
      fireEvent.click(confirmButton());
      expect(previewMutate).toHaveBeenCalledTimes(1);
      expect(readForecast).not.toHaveBeenCalled();
      expect(confirmMutate).not.toHaveBeenCalled();

      finish({ data: PRESENTES });
      await waitFor(() => expect(confirmButton()).toBeEnabled());
      await startImport();
      await waitForResult();
      const [sent] = confirmMutate.mock.calls[0]![0].data.items;
      expect(sent).toMatchObject({ categoryId: PRESENTES.id });
    });

    it('se a criação falha, confirmar volta a valer', async () => {
      let fail: (reason: unknown) => void = () => {};
      createCategory.mockReturnValue(new Promise((_, reject) => (fail = reject)));
      await typeNewCategory();

      fireEvent.click(screen.getByRole('button', { name: 'Criar' }));
      await waitFor(() => expect(confirmButton()).toBeDisabled());
      fail({ data: { error: 'Servidor indisponível' } });

      await waitFor(() => expect(confirmButton()).toBeEnabled());
    });

    it('Enter repetido cria uma categoria só', async () => {
      createCategory.mockReturnValue(new Promise(() => {}));
      const name = await typeNewCategory();

      fireEvent.keyDown(name, { key: 'Enter' });
      await waitFor(() => expect(confirmButton()).toBeDisabled());
      fireEvent.keyDown(name, { key: 'Enter' });

      expect(createCategory).toHaveBeenCalledTimes(1);
    });

    it('durante a gravação não dá para criar categoria', async () => {
      confirmMutate.mockReturnValue(new Promise(() => {}));
      const name = await typeNewCategory();

      await startImport();
      await waitFor(() => expect(confirmMutate).toHaveBeenCalledTimes(1));
      fireEvent.keyDown(name, { key: 'Enter' });
      fireEvent.click(screen.getByRole('button', { name: 'Criar' }));

      expect(name).toBeDisabled();
      expect(createCategory).not.toHaveBeenCalled();
    });
  });

  it('arquivo único sem categoria obrigatória só confirma depois da escolha', async () => {
    const row = item({
      title: 'Loja Exemplo',
      suggestedCategoryId: null,
      suggestionSource: 'fallback',
    });
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([row]) }) };
    renderPage();

    upload('extrato.ofx');

    expect(await screen.findByText('Loja Exemplo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar check-in' })).toBeDisabled();
    expect(accountRow().getByRole('alert')).toHaveTextContent('Escolha a categoria');
    expect(
      screen.getByRole('heading', { name: 'Nada pronto para salvar ainda' })
    ).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('button', { name: /^Categoria de Loja Exemplo/ }), {
      key: 'Enter',
    });
    fireEvent.click(screen.getByRole('menuitemradio', { name: MERCADO.name }));

    expect(screen.getByRole('button', { name: 'Confirmar check-in' })).toBeEnabled();
    expect(screen.getByText('Lidos em 1 arquivo')).toBeInTheDocument();
  });

  it('o aviso do botão não conta a dúvida de um arquivo que fica de fora', async () => {
    const row = item({
      externalId: 'acc:9',
      title: 'Loja Exemplo',
      suggestedCategoryId: null,
      suggestionSource: 'fallback',
    });
    previewByFile = {
      'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      'falta.ofx': async () => ({ data: previewOf([row]) }),
    };
    renderPage();

    upload('bom.ofx', 'falta.ofx');

    expect(await screen.findByText('1 em aberto')).toBeInTheDocument();
    expect(
      screen.getByText('1 arquivo fica de fora. Nada é salvo antes disso.')
    ).toBeInTheDocument();
  });

  it('sem as categorias o resultado não chama todo gasto de "Outros"', async () => {
    categories = undefined;
    await finishCheckIn();

    expect(
      screen.getByText('Os gastos foram salvos, mas as categorias não carregaram.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Outros/ })).not.toBeInTheDocument();
  });

  it('só com arquivo em erro não mostra exceções nem resumo', async () => {
    accounts = [account({}), account({ id: 'caixinha', name: 'Reserva', type: 'savings' })];
    renderPage();

    upload('foto.png');

    expect(await screen.findByRole('alert')).toHaveTextContent('Envie um arquivo .ofx ou .pdf');
    expect(screen.getByRole('button', { name: '+ Outro arquivo' })).toBeEnabled();
    await waitForSwap();
    expect(screen.queryByRole('button', { name: 'Confirmar check-in' })).not.toBeInTheDocument();
    expect(screen.queryByText('Nada para revisar')).not.toBeInTheDocument();
  });

  it('transferência em aberto conta no aviso e não bloqueia', async () => {
    const row = item({
      status: 'transfer',
      transferOf: { transactionId: 'outra-ponta', accountId: INTER },
    });
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([row]) }) };
    renderPage();

    upload('extrato.ofx');

    expect(await screen.findByRole('button', { name: 'Confirmar check-in' })).toBeEnabled();
    expect(screen.getByText('1 em aberto')).toBeInTheDocument();
    expect(screen.getByText(/O que ficar em aberto entra como lançamento comum/)).toBeVisible();
  });

  describe('foco no título', () => {
    it('ao escolher arquivos, recebe o foco sem rolar a página para longe da bandeja', () => {
      previewByFile = { 'extrato.ofx': () => new Promise(() => {}) };
      renderPage();
      const focus = vi.spyOn(pageTitle('Tudo em dia'), 'focus');

      upload('extrato.ofx');

      expect(pageTitle('Tudo em dia')).toHaveFocus();
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
      expect(fileCard('extrato.ofx').getByText('lendo...')).toBeInTheDocument();
    });

    const twoAccounts = () => [
      account({}),
      account({ id: NUBANK, name: 'Nubank', isDefault: false }),
    ];

    it('remover o último arquivo volta à faixa de envio', async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      renderPage();
      upload('extrato.ofx');
      await waitForRead('extrato.ofx');

      openFileMenu('extrato.ofx');
      fireEvent.click(screen.getByRole('menuitem', { name: 'Remover arquivo' }));

      expect(await screen.findByRole('button', { name: 'Escolher arquivos' })).toBeInTheDocument();
      await waitFor(() => expect(pageTitle('Tudo em dia')).toHaveFocus());
    });

    it('mover um de dois arquivos não devolve o foco ao menu que ficou', async () => {
      accounts = twoAccounts();
      previewByFile = {
        'a.ofx': vi
          .fn()
          .mockResolvedValueOnce({ data: previewOf([CATEGORIZED]) })
          .mockResolvedValue({ data: previewOf([CATEGORIZED], { accountId: NUBANK }) }),
        'b.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
      };
      renderPage();
      upload('a.ofx', 'b.ofx');
      await waitForRead('2 arquivos');
      const focus = vi.spyOn(pageTitle('Tudo em dia'), 'focus');

      openFileMenu('2 arquivos');
      fireEvent.click(screen.getAllByRole('menuitem', { name: 'Mover para Nubank' })[0]!);

      await waitForRead('a.ofx', 'Nubank');
      await waitForRead('b.ofx');
      await waitFor(() => expect(pageTitle('Tudo em dia')).toHaveFocus());
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    });

    it('fechar o menu sem escolher devolve o foco ao botão', async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      renderPage();
      upload('extrato.ofx');
      await waitForRead('extrato.ofx');

      openFileMenu('extrato.ofx');
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Opções de extrato.ofx' })).toHaveFocus()
      );
    });

    it.each([2, 5])('escolher a conta na bandeja, com %i contas', async (total) => {
      accounts = Array.from({ length: total }, (_, position) =>
        account({ id: `conta-${position}`, name: `Banco ${position}` })
      );
      previewByFile = {
        'novo.ofx': vi
          .fn()
          .mockResolvedValueOnce({ data: NEEDS_ACCOUNT })
          .mockResolvedValue({ data: previewOf([CATEGORIZED], { accountId: 'conta-1' }) }),
      };
      renderPage();
      upload('novo.ofx');
      await waitFor(() => expect(fileCard('novo.ofx').getByText(/De qual conta/)).toBeVisible());
      const focus = vi.spyOn(pageTitle('Tudo em dia'), 'focus');

      if (total > 4) {
        const select = screen.getByRole('combobox', { name: 'Conta de novo.ofx' });
        select.focus();
        fireEvent.keyDown(select, { key: 'Enter' });
        fireEvent.click(screen.getByRole('option', { name: 'Banco 1' }));
      } else {
        const choice = screen.getByRole('button', { name: 'Banco 1' });
        choice.focus();
        fireEvent.click(choice);
      }

      await waitForRead('novo.ofx', 'Banco 1');
      await waitFor(() => expect(pageTitle('Tudo em dia')).toHaveFocus());
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    });

    it('remover um arquivo da bandeja', async () => {
      renderPage();
      upload('foto.png');
      const remove = await screen.findByRole('button', { name: 'Remover foto.png' });
      const focus = vi.spyOn(pageTitle('Tudo em dia'), 'focus');

      remove.focus();
      fireEvent.click(remove);

      expect(pageTitle('Tudo em dia')).toHaveFocus();
      // Aqui nada é lido: o título com o foco tem que estar à vista.
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: false });
    });

    it('novo check-in', async () => {
      await finishCheckIn();
      const restart = screen.getByRole('button', { name: 'Novo check-in' });

      restart.focus();
      fireEvent.click(restart);

      expect(pageTitle('Tudo em dia')).toHaveFocus();
      expect(screen.getByRole('button', { name: 'Escolher arquivos' })).toBeInTheDocument();
    });
  });

  describe('montagem no celular e sem exceções', () => {
    let rules: ICompiledRule[] = [];

    beforeAll(async () => {
      rules = await compileCss(path.resolve(import.meta.dirname, '../../../globals.css'));
    }, 30_000);

    const openPlainReview = async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      const { container } = renderPage();
      upload('extrato.ofx');
      await screen.findByRole('button', { name: 'Confirmar check-in' });
      return container;
    };

    // Largura de celular com movimento: fora as regras de md para cima e o @starting-style.
    const mobileValue = (element: Element, property: string) =>
      rules
        .filter(
          ({ selector, atRules, declarations }) =>
            property in declarations &&
            /^\.[^:]+(\\:[^:]+)*$/.test(selector) &&
            element.matches(selector) &&
            !atRules.some((atRule) => /starting-style|^@media \(min-width/.test(atRule))
        )
        .at(-1)?.declarations[property];

    it('o painel que troca não anima nem guarda translate, que prenderia o botão fixo', async () => {
      await openPlainReview();
      const button = screen.getByRole('button', { name: 'Confirmar check-in' });
      const panel = button.closest('[class*="starting:"]')!;

      expect(mobileValue(panel, 'transition-property')).toBe('opacity');
      expect(mobileValue(panel, 'translate')).toBe('none');

      fireEvent.click(button);
      await waitFor(() => expect(panel).toHaveAttribute('inert'));
      expect(mobileValue(panel, 'translate')).toBe('none');
      await waitForResult();
    });

    it('com movimento reduzido o painel troca sem transição', async () => {
      await openPlainReview();
      const panel = screen
        .getByRole('button', { name: 'Confirmar check-in' })
        .closest('[class*="starting:"]')!;
      const reduced = rules.filter(
        ({ selector, atRules, declarations }) =>
          'transition-property' in declarations &&
          /^\.[^:]+(\\:[^:]+)*$/.test(selector) &&
          panel.matches(selector) &&
          !atRules.some((atRule) => /no-preference|starting-style/.test(atRule))
      );

      expect(reduced.at(-1)?.declarations['transition-property']).toBe('none');
    });

    it('entre 768 e 997 px o botão fixo começa depois da barra lateral e encosta embaixo', async () => {
      await openPlainReview();
      const bar = screen.getByRole('button', { name: 'Confirmar check-in' }).parentElement!;
      const tabletValue = (property: string) =>
        rules
          .filter(
            ({ selector, atRules, declarations }) =>
              property in declarations &&
              bar.matches(selector) &&
              atRules.includes('@media (min-width: 768px)') &&
              atRules.includes('@media not all and (min-width: 997px)')
          )
          .at(-1)?.declarations[property];

      expect(tabletValue('left')).toBe('var(--sidebar-offset, 0px)');
      expect(tabletValue('bottom')).toBe('0');
    });

    it('a coluna única não cresce com nome comprido', async () => {
      await openPlainReview();
      const grid = screen.getByText('Lidos em 1 arquivo').closest('.grid')!;

      expect(mobileValue(grid, 'grid-template-columns')).toBe('repeat(1, minmax(0, 1fr))');
    });

    it('sem exceções nem campos do banco o resumo ocupa a largura toda', async () => {
      await openPlainReview();
      const card = screen.getByText('Lidos em 1 arquivo').closest('section')!;

      expect(card.parentElement!.parentElement!.children).toHaveLength(1);
      expect(card.parentElement).toHaveClass('only:col-span-full');
    });
  });

  it('confirma cartões antes das contas correntes', async () => {
    const CARD = '44444444-4444-4444-4444-444444444444';
    accounts = [
      account({}),
      account({ id: CARD, name: 'Cartão', type: 'credit_card', isDefault: false }),
    ];
    previewByFile = {
      'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      'fatura.pdf': async () => ({
        data: previewOf([item({ externalId: 'card:1' })], { accountId: CARD }),
      }),
    };
    renderPage();

    upload('extrato.ofx', 'fatura.pdf');
    await waitForRead('fatura.pdf', 'Cartão');
    await startImport();

    await waitForResult();
    expect(confirmMutate.mock.calls.map(([{ data }]) => data.accountId)).toEqual([CARD, INTER]);
  });

  it('duplo clique em Confirmar check-in confirma uma vez', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitForRead('extrato.ofx');
    const button = await screen.findByRole('button', { name: 'Confirmar check-in' });
    fireEvent.click(button);
    fireEvent.click(button);

    await waitForResult();
    expect(confirmMutate).toHaveBeenCalledTimes(1);
  });

  describe('fatura aberta', () => {
    const NUBANK_CARD = '55555555-5555-5555-5555-555555555555';
    const INTER_CARD = '66666666-6666-6666-6666-666666666666';
    const C6_CARD = '77777777-7777-7777-7777-777777777777';
    const BANK_FIELDS_TITLE = 'Confira no app do banco, se quiser';
    const DUE_DATE = '2027-01-02T03:00:00.000Z';
    const INFORMED_AT = '2026-12-10T03:00:00.000Z';
    // Diferente do vencimento do GET: o resumo tem de mostrar o que o PUT gravou.
    const SAVED_DUE_DATE = '2027-02-02T03:00:00.000Z';
    const saved = {
      data: { dueDate: SAVED_DUE_DATE, amount: 0, informedAt: INFORMED_AT },
    };

    beforeEach(() => {
      openBillMutate.mockResolvedValue(saved);
    });

    const card = (
      id: string,
      name: string,
      amount: number | null = null,
      overrides: Partial<Account> = {}
    ) =>
      account({
        id,
        name,
        type: 'credit_card',
        isDefault: false,
        openBill: { dueDate: DUE_DATE, amount, informedAt: amount === null ? null : INFORMED_AT },
        ...overrides,
      });

    const openReview = async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      upload('extrato.ofx');
      await waitForRead('extrato.ofx');
      await screen.findByRole('button', { name: 'Confirmar check-in' });
    };

    const openBillField = (name: string) =>
      screen.getByRole('textbox', { name: `Fatura aberta ${name}` });

    const typeOpenBill = (name: string, value: string) =>
      fireEvent.change(openBillField(name), { target: { value } });

    const confirmCheckIn = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar check-in' }));
      await waitForResult();
    };

    it('mostra um campo por cartão ativo, com o vencimento e o valor já informado', async () => {
      accounts = [
        account({}),
        card(NUBANK_CARD, 'Crédito Nubank'),
        card(INTER_CARD, 'Crédito Inter', 50000),
        card(C6_CARD, 'Crédito C6', 0),
        card('inativo', 'Crédito Antigo', null, { isActive: false }),
      ];
      renderPage();

      await openReview();

      expect(screen.getByRole('heading', { name: BANK_FIELDS_TITLE })).toBeInTheDocument();
      expect(screen.getAllByText('vence 02/01')).toHaveLength(3);
      expect(screen.queryByText('Crédito Antigo')).not.toBeInTheDocument();
      expect(openBillField('Crédito Nubank')).toHaveValue('');
      expect(openBillField('Crédito Nubank')).toHaveAccessibleDescription(
        /^vence 02\/01 Compras desde o último fechamento\. Não some a fatura já fechada\./
      );
      expect(openBillField('Crédito Nubank')).not.toHaveAccessibleDescription(/informado/);
      expect(openBillField('Crédito Inter')).toHaveAccessibleDescription(
        /informado R\$\s500,00 em 10\/12/
      );
      expect(openBillField('Crédito C6')).toHaveAccessibleDescription(
        /informado R\$\s0,00 em 10\/12/
      );
    });

    it('sem cartão não mostra o bloco', async () => {
      renderPage();

      await openReview();

      expect(screen.queryByRole('heading', { name: BANK_FIELDS_TITLE })).not.toBeInTheDocument();
    });

    it('grava depois da importação e antes de reler o Saldo Livre', async () => {
      const order: string[] = [];
      readForecast.mockImplementation(async () => {
        order.push('forecast');
        return forecastOf(10000);
      });
      confirmMutate.mockImplementation(async () => {
        order.push('confirm');
        return RESULT;
      });
      openBillMutate.mockImplementation(async () => {
        order.push('open-bill');
        return saved;
      });
      accounts = [account({}), card(NUBANK_CARD, 'Crédito Nubank')];
      const client = new QueryClient();
      const invalidate = vi.spyOn(client, 'invalidateQueries');
      renderPage(client);

      await openReview();
      typeOpenBill('Crédito Nubank', '80000');
      expect(openBillField('Crédito Nubank')).toHaveValue('800,00');
      await confirmCheckIn();

      expect(openBillMutate).toHaveBeenCalledWith({ id: NUBANK_CARD, data: { amount: 80000 } });
      expect(order).toEqual(['forecast', 'confirm', 'open-bill', 'forecast']);
      expect(
        screen.getByText(
          /Crédito Nubank: fatura aberta que vence 02\/02 atualizada para R\$\s800,00/
        )
      ).toBeInTheDocument();

      // Invalidar só antes do PUT deixaria a fatura antiga em cache.
      const savedAt = openBillMutate.mock.invocationCallOrder[0]!;
      const invalidatedAfter = invalidate.mock.calls
        .filter((_, index) => invalidate.mock.invocationCallOrder[index]! > savedAt)
        .map(([filters]) => filters?.queryKey?.[0]);
      expect(invalidatedAfter).toEqual(
        expect.arrayContaining([
          '/overview/card-bills',
          '/overview/card-bills/history',
          '/overview/money-flow',
          '/overview/forecast',
          '/accounts/',
        ])
      );
    });

    it('campo vazio mantém o valor anterior e zero digitado é gravado', async () => {
      accounts = [
        account({}),
        card(NUBANK_CARD, 'Crédito Nubank', 50000),
        card(INTER_CARD, 'Crédito Inter'),
      ];
      renderPage();

      await openReview();
      typeOpenBill('Crédito Nubank', '5');
      typeOpenBill('Crédito Nubank', '');
      typeOpenBill('Crédito Inter', '000');
      await confirmCheckIn();

      expect(openBillMutate).toHaveBeenCalledTimes(1);
      expect(openBillMutate).toHaveBeenCalledWith({ id: INTER_CARD, data: { amount: 0 } });
    });

    it('falha num cartão aparece no resumo sem desfazer a importação', async () => {
      openBillMutate
        .mockRejectedValueOnce({ data: { error: 'Só cartão tem fatura aberta' } })
        .mockResolvedValue(saved);
      accounts = [
        account({}),
        card(NUBANK_CARD, 'Crédito Nubank'),
        card(INTER_CARD, 'Crédito Inter'),
      ];
      renderPage();

      await openReview();
      typeOpenBill('Crédito Nubank', '80000');
      typeOpenBill('Crédito Inter', '10000');
      await confirmCheckIn();

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Crédito Nubank: Só cartão tem fatura aberta'
      );
      expect(
        screen.getByText(
          /Crédito Inter: fatura aberta que vence 02\/02 atualizada para R\$\s100,00/
        )
      ).toBeInTheDocument();
      expect(screen.getByText(/1 transação importada/)).toBeInTheDocument();
      expect(confirmMutate).toHaveBeenCalledTimes(1);
    });

    it('nova tentativa regrava só o cartão que falhou e mantém os resultados anteriores', async () => {
      confirmMutate.mockRejectedValueOnce({ data: { error: 'Servidor indisponível' } });
      openBillMutate
        .mockRejectedValueOnce({ data: { error: 'Só cartão tem fatura aberta' } })
        .mockResolvedValue(saved);
      accounts = [
        account({}),
        card(NUBANK_CARD, 'Crédito Nubank'),
        card(INTER_CARD, 'Crédito Inter'),
      ];
      previewByFile = {
        'falha.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }),
        'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      };
      renderPage();

      upload('falha.ofx', 'bom.ofx');
      await waitForRead('2 arquivos');
      await screen.findByRole('button', { name: 'Confirmar check-in' });
      typeOpenBill('Crédito Nubank', '80000');
      typeOpenBill('Crédito Inter', '10000');
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar check-in' }));
      await waitFor(() => expect(openBillMutate).toHaveBeenCalledTimes(2));

      fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
      await waitForResult();

      expect(openBillMutate).toHaveBeenCalledTimes(3);
      expect(openBillMutate).toHaveBeenLastCalledWith({ id: NUBANK_CARD, data: { amount: 80000 } });
      const results = within(screen.getByRole('list', { name: 'Faturas abertas informadas' }));
      expect(results.getByText(/Crédito Nubank: fatura aberta .* R\$\s800,00/)).toBeInTheDocument();
      expect(results.getByText(/Crédito Inter: fatura aberta .* R\$\s100,00/)).toBeInTheDocument();
      expect(results.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('cada campo tem nome acessível próprio, igual ao texto visível', async () => {
      accounts = [
        account({}),
        card(NUBANK_CARD, 'Crédito Nubank'),
        card(INTER_CARD, 'Crédito Inter'),
      ];
      renderPage();

      await openReview();

      expect(openBillField('Crédito Nubank')).not.toBe(openBillField('Crédito Inter'));
      expect(screen.getByText('Fatura aberta Crédito Nubank')).toBeVisible();
      expect(screen.getByText('Fatura aberta Crédito Inter')).toBeVisible();
    });
  });

  describe('caixinha', () => {
    const RESERVE = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const TRIP = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

    const savings = (id: string, name: string, currentBalance: number) =>
      account({ id, name, type: 'savings', isDefault: false, currentBalance });

    const balanceField = (name: string) =>
      screen.getByRole('textbox', { name: `${name}, saldo bruto` });

    it('grava o saldo digitado e lista a conferência, com a falha em destaque', async () => {
      updateAccountMutate.mockRejectedValueOnce({ data: { error: 'Servidor indisponível' } });
      accounts = [account({}), savings(RESERVE, 'Reserva', 100000), savings(TRIP, 'Viagem', 50000)];
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      renderPage();

      upload('extrato.ofx');
      await waitForRead('extrato.ofx');
      const confirmButton = await screen.findByRole('button', { name: 'Confirmar check-in' });

      expect(balanceField('Reserva')).toHaveAccessibleDescription(
        /^estimado R\$\s1\.000,00 Antes do imposto de renda\. Não é o valor líquido$/
      );
      expect(balanceField('Reserva')).toHaveAttribute('inputmode', 'numeric');
      expect(balanceField('Reserva')).toHaveAttribute('placeholder', '0,00');
      fireEvent.change(balanceField('Reserva'), { target: { value: '120000' } });
      fireEvent.change(balanceField('Viagem'), { target: { value: '50000' } });
      expect(balanceField('Reserva')).toHaveValue('1.200,00');

      fireEvent.click(confirmButton);
      await waitForResult();

      expect(updateAccountMutate).toHaveBeenCalledWith({
        id: RESERVE,
        data: { openingBalance: 120000, openingBalanceDate: expect.any(String) },
      });
      const results = within(screen.getByRole('list', { name: 'Caixinhas conferidas' }));
      expect(results.getByRole('alert')).toHaveTextContent('Reserva: Servidor indisponível');
      expect(results.getByRole('alert')).toHaveClass('text-expense-strong');
      expect(results.getByText('Viagem: igual à estimativa')).toHaveClass('text-muted-foreground');
      expect(
        screen.queryByRole('list', { name: 'Faturas abertas informadas' })
      ).not.toBeInTheDocument();
    });

    it('nova tentativa regrava só a caixinha que falhou e mantém os resultados anteriores', async () => {
      confirmMutate.mockRejectedValueOnce({ data: { error: 'Servidor indisponível' } });
      updateAccountMutate
        .mockRejectedValueOnce({ data: { error: 'Servidor indisponível' } })
        .mockResolvedValue({ data: {} });
      accounts = [account({}), savings(RESERVE, 'Reserva', 100000), savings(TRIP, 'Viagem', 50000)];
      previewByFile = {
        'falha.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }),
        'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      };
      renderPage();

      upload('falha.ofx', 'bom.ofx');
      await waitForRead('2 arquivos');
      await screen.findByRole('button', { name: 'Confirmar check-in' });
      fireEvent.change(balanceField('Reserva'), { target: { value: '120000' } });
      fireEvent.change(balanceField('Viagem'), { target: { value: '50000' } });
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar check-in' }));
      await waitFor(() => expect(updateAccountMutate).toHaveBeenCalledTimes(2));

      fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
      await waitForResult();

      expect(updateAccountMutate).toHaveBeenCalledTimes(3);
      expect(updateAccountMutate).toHaveBeenLastCalledWith({
        id: RESERVE,
        data: { openingBalance: 120000, openingBalanceDate: expect.any(String) },
      });
      const results = within(screen.getByRole('list', { name: 'Caixinhas conferidas' }));
      expect(results.getByText(/Reserva:/)).toBeInTheDocument();
      expect(results.getByText(/Viagem:/)).toBeInTheDocument();
      expect(results.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
