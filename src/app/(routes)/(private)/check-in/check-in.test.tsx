import type { Account } from '@/api/generated/types/Account';
import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type {
  ICheckInExternalIdRow,
  ICheckInHeaderMockProps,
  ICheckInPreviewMutateArgs,
  ICheckInPreviewResponse,
  ICheckInWrapperProps,
  ImportPreviewItem,
} from '@/types/routes-check-in.type';
import { SidebarProvider } from '@/components/ui/sidebar';
import { FN_UTILS_DATE } from '@/lib/date';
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
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCheckInAction } from './check-in.action';
import CheckInPage from './page';
import { toBase64Url } from './import-statement.helpers';

const FILE_LABEL = /Solte os extratos aqui/;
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
let previewByFile: Record<string, () => Promise<ICheckInPreviewResponse>>;

const previewMutate = vi.fn(({ data }: ICheckInPreviewMutateArgs) => {
  const entry = Object.entries(previewByFile).find(([name]) => contentOf(name) === data.file);
  return entry![1]();
});
const confirmMutate = vi.fn();
const readForecast = vi.fn();
const openBillMutate = vi.fn();
const updateAccountMutate = vi.fn();

vi.mock('@/components/layout/header', () => ({
  Header: ({ title }: ICheckInHeaderMockProps) => <h1>{title}</h1>,
}));
vi.mock('@/api/generated/hooks/accounts/accounts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetAccounts: () => ({ data: { data: accounts }, isLoading: false, isError: false }),
  usePutAccountsIdOpenBill: () => ({ mutateAsync: openBillMutate }),
  usePutAccountsId: () => ({ mutateAsync: updateAccountMutate }),
  getAccounts: async () => ({ data: accounts }),
}));
vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({ data: { data: [MERCADO, OUTROS] } }),
  usePostCategoriesCreate: () => ({ isPending: false, mutate: vi.fn() }),
}));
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

const fileCard = (name: string) =>
  within(screen.getByRole('listitem', { name: `Arquivo ${name}` }));

// Continuar abre o resumo; só o botão de lá grava.
const startImport = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Confirmar check-in' }));
};

const forecastOf = (total: number) => ({
  data: { freeBalance: { total, components: { accountsBalance: 20000, otherIncome: 0 } } },
});
const RESULT = { data: { created: 1, skipped: 0, billsPaid: 0, transfers: 0, linked: 0 } };

// O Radix Select abre pelo teclado; jsdom não tem scrollIntoView.
const chooseOption = (trigger: HTMLElement, option: string) => {
  fireEvent.keyDown(trigger, { key: 'Enter' });
  fireEvent.click(screen.getByRole('option', { name: option }));
};

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  accounts = [account({})];
  previewByFile = {};
  previewMutate.mockClear();
  confirmMutate.mockReset();
  confirmMutate.mockResolvedValue(RESULT);
  openBillMutate.mockReset();
  openBillMutate.mockResolvedValue({ data: {} });
  updateAccountMutate.mockReset();
  updateAccountMutate.mockResolvedValue({ data: {} });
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
    await waitFor(() => expect(fileCard('bom.ofx').getByText('Pronto')).toBeInTheDocument());

    await startImport();

    await screen.findByText('Saldo Livre depois');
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

    const select = await screen.findByRole('combobox', { name: 'Conta de novo.ofx' });
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();

    fireEvent.keyDown(select, { key: 'Enter' });
    expect(screen.queryByRole('option', { name: 'Antiga' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: 'Nubank' }));

    await waitFor(() => expect(fileCard('novo.ofx').getByText('Pronto')).toBeInTheDocument());
    expect(previewMutate.mock.calls[0]![0].data).not.toHaveProperty('accountId', NUBANK);
    expect(previewMutate.mock.calls[1]![0].data).toMatchObject({
      file: contentOf('novo.ofx'),
      accountId: NUBANK,
    });

    await startImport();

    await screen.findByText('Saldo Livre depois');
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
    await waitFor(() => expect(fileCard('bom.ofx').getByText('Pronto')).toBeInTheDocument());

    await startImport();

    await waitFor(() => expect(fileCard('bom.ofx').getByText('Importado')).toBeInTheDocument());
    expect(screen.getByRole('combobox', { name: 'Conta de novo.ofx' })).toBeInTheDocument();
    expect(screen.queryByText('Saldo Livre depois')).not.toBeInTheDocument();

    fireEvent.click(fileCard('novo.ofx').getByRole('button', { name: 'Remover' }));

    expect(await screen.findByText('Saldo Livre depois')).toBeInTheDocument();
  });

  it('mesma conta em dois arquivos segue independente', async () => {
    previewByFile = {
      'a.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
      'b.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
    };
    renderPage();

    upload('a.ofx', 'b.ofx');
    await waitFor(() => expect(fileCard('b.ofx').getByText('Pronto')).toBeInTheDocument());
    await startImport();

    await screen.findByText('Saldo Livre depois');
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
    expect(fileCard('extrato.ofx').getByText('Revisar')).toBeInTheDocument();

    await startImport();

    await screen.findByText('Saldo Livre depois');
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

    await screen.findByText('Saldo Livre depois');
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

    await screen.findByText('Saldo Livre depois');
    const [row] = confirmMutate.mock.calls[0]![0].data.items;
    expect(row).toMatchObject({ categoryId: MERCADO.id });
    expect(row).not.toHaveProperty('duplicateOf');
  });

  it('não bloqueia arquivo sem nada novo', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([IMPORTED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());

    await startImport();

    await screen.findByText('Saldo Livre depois');
    expect(confirmMutate.mock.calls[0]![0].data).toMatchObject({ items: [], billPayments: [] });
  });

  it('mostra vencimento e total da fatura no resumo', async () => {
    previewByFile = {
      'fatura.pdf': async () => ({
        data: previewOf([CATEGORIZED], {
          bill: { dueDate: '2026-11-10T03:00:00.000Z', total: 99900 },
        }),
      }),
    };
    renderPage();

    upload('fatura.pdf');

    expect(await screen.findByText(/Fatura com vencimento em/)).toHaveTextContent('10/11/2026');
    expect(screen.getByRole('alert')).toHaveTextContent('não bate com o total da fatura');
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

    await screen.findByText(/Fatura com vencimento em/);
    expect(screen.queryByText(/não bate com o total da fatura/)).not.toBeInTheDocument();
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
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());

    fireEvent.click(fileCard('extrato.ofx').getByRole('button', { name: 'Trocar conta' }));
    chooseOption(screen.getByRole('combobox', { name: 'Conta de extrato.ofx' }), 'Nubank');

    await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(2));
    expect(previewMutate.mock.calls[1]![0].data).toMatchObject({ accountId: NUBANK });
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());

    await startImport();

    await screen.findByText('Saldo Livre depois');
    expect(confirmMutate.mock.calls[0]![0].data).toMatchObject({ accountId: NUBANK });
  });

  it('offers no account change when only one account fits', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());

    expect(
      fileCard('extrato.ofx').queryByRole('button', { name: 'Trocar conta' })
    ).not.toBeInTheDocument();
  });

  it('falha ao confirmar mantém revisão do arquivo', async () => {
    confirmMutate.mockRejectedValueOnce({ data: { error: 'Servidor indisponível' } });
    previewByFile = {
      'falha.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }),
      'bom.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
    };
    renderPage();

    upload('falha.ofx', 'bom.ofx');
    await waitFor(() => expect(fileCard('bom.ofx').getByText('Pronto')).toBeInTheDocument());
    await startImport();

    expect(await screen.findByRole('alert')).toHaveTextContent('Servidor indisponível');
    await waitFor(() => expect(fileCard('bom.ofx').getByText('Importado')).toBeInTheDocument());
    expect(screen.getByText('BOX CHINA')).toBeInTheDocument();
    expect(screen.queryByText('Saldo Livre depois')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Saldo Livre depois')).toBeInTheDocument();
    expect(confirmMutate).toHaveBeenCalledTimes(3);
  });

  it('tela final mostra Saldo Livre antes e depois', async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    readForecast.mockResolvedValueOnce(forecastOf(10000)).mockResolvedValueOnce(forecastOf(7500));
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage(client);

    upload('extrato.ofx');
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
    await startImport();

    const before = (await screen.findByText('Saldo Livre antes')).closest('div')!;
    const after = screen.getByText('Saldo Livre depois').closest('div')!;
    expect(before).toHaveTextContent('R$ 100,00');
    expect(after).toHaveTextContent('R$ 75,00');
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
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
    await startImport();

    await screen.findByText('Saldo Livre depois');
    expect(order).toEqual(['forecast', 'confirm', 'forecast']);
  });

  it('sem o valor anterior mostra só o depois', async () => {
    readForecast.mockRejectedValueOnce(new Error('offline'));
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
    await startImport();

    expect(await screen.findByText('Saldo Livre depois')).toBeInTheDocument();
    expect(screen.queryByText('Saldo Livre antes')).not.toBeInTheDocument();
  });

  const finishCheckIn = async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    const view = renderPage();

    upload('extrato.ofx');
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
    await startImport();
    await screen.findByRole('heading', { name: 'Check-in concluído' });

    return view;
  };

  it('tela final leva o foco para o título', async () => {
    await finishCheckIn();

    expect(screen.getByRole('heading', { name: 'Check-in concluído' })).toHaveFocus();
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

    expect(screen.getByText('Saldo Livre depois')).toHaveClass('text-muted-foreground');
  });

  it('exceção mostra o valor com a cor de texto do tema', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([UNCATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');

    expect(await screen.findByText(/− R\$\s25,00/)).toHaveClass('text-expense-strong');
  });

  it('enquanto lê, o campo de arquivo continua focável e ignora novos arquivos', async () => {
    let finishPreview: (value: ICheckInPreviewResponse) => void = () => {};
    previewByFile = {
      'lento.ofx': () =>
        new Promise((resolve) => {
          finishPreview = resolve;
        }),
    };
    renderPage();
    const input = screen.getByLabelText(FILE_LABEL);

    input.focus();
    upload('lento.ofx');
    await waitFor(() => expect(previewMutate).toHaveBeenCalledTimes(1));

    expect(input).not.toBeDisabled();
    expect(input).toHaveAttribute('aria-disabled', 'true');
    expect(input).toHaveFocus();
    expect(fireEvent.click(input)).toBe(false);

    upload('outro.ofx');
    expect(screen.queryByRole('listitem', { name: 'Arquivo outro.ofx' })).not.toBeInTheDocument();

    finishPreview({ data: previewOf([CATEGORIZED]) });
    await waitFor(() => expect(input).toHaveAttribute('aria-disabled', 'false'));
    expect(fireEvent.click(input)).toBe(true);
  });

  it('mostra contas com frescor e link para corrigir saldo', () => {
    accounts = [
      account({}),
      account({ id: NUBANK, name: 'Nubank', dataThrough: null, freshness: 'empty' }),
      account({ id: 'inativa', name: 'Antiga', isActive: false }),
    ];
    renderPage();

    expect(screen.getByText('Inter em dia')).toBeInTheDocument();
    expect(screen.getByText('Nubank sem dados')).toBeInTheDocument();
    expect(screen.queryByText(/Antiga/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Corrigir saldo' })).toHaveAttribute(
      'href',
      '/accounts'
    );
  });

  it('mostra o período do último arquivo ao lado do frescor', () => {
    accounts = [
      account({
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

    expect(screen.getByText('Inter em dia · último extrato: 10/10 a 14/11')).toBeInTheDocument();
    expect(screen.getByText('Nubank em dia · última fatura: venc. 10/11')).toBeInTheDocument();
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
      await waitFor(() => expect(fileCard('bom.ofx').getByText('Pronto')).toBeInTheDocument());
    });

    it('na confirmação não trava o lote', async () => {
      confirmMutate.mockRejectedValueOnce(BAD_GATEWAY);
      previewByFile = {
        'ruim.ofx': async () => ({ data: previewOf([CATEGORIZED]) }),
        'bom.ofx': async () => ({ data: previewOf([item({ externalId: 'acc:9' })]) }),
      };
      renderPage();

      upload('ruim.ofx', 'bom.ofx');
      await waitFor(() => expect(fileCard('bom.ofx').getByText('Pronto')).toBeInTheDocument());
      await startImport();

      expect(await screen.findByRole('alert')).toHaveTextContent('Erro inesperado');
      await waitFor(() => expect(fileCard('bom.ofx').getByText('Importado')).toBeInTheDocument());
      expect(fileCard('ruim.ofx').getByRole('button', { name: 'Tentar novamente' })).toBeEnabled();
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
      await waitFor(() => expect(fileCard('nubank.ofx').getByText('Pronto')).toBeInTheDocument());
      await startImport();

      const choice = await screen.findByRole('radio', { name: 'Transferência' });
      expect(choice).not.toBeChecked();
      expect(confirmMutate).toHaveBeenCalledTimes(1);
      fireEvent.click(choice);
      await startImport();

      await screen.findByText('Saldo Livre depois');
      const refreshed = previewMutate.mock.calls[2]![0].data;
      expect(refreshed).toEqual({ file: contentOf('nubank.ofx'), accountId: NUBANK });
      const [row] = confirmMutate.mock.calls[1]![0].data.items;
      expect(row).toMatchObject({ transferOf: OTHER_SIDE.transactionId });
      expect(row).not.toHaveProperty('categoryId');
    });

    it('transferência sugerida entra como lançamento comum se o usuário não escolher', async () => {
      const row = asTransfer(item({ externalId: 'acc:8', title: 'Conta de luz' }));
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([row]) }) };
      renderPage();

      upload('extrato.ofx');
      await waitFor(() => expect(fileCard('extrato.ofx').getByText('Revisar')).toBeInTheDocument());
      for (const option of screen.getAllByRole('radio')) expect(option).not.toBeChecked();
      await startImport();

      await screen.findByText('Saldo Livre depois');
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
      await waitFor(() => expect(fileCard('nubank.ofx').getByText('Revisar')).toBeInTheDocument());
      const exceptions = within(screen.getByRole('list', { name: 'Exceções' }));
      fireEvent.click(exceptions.getByRole('radio', { name: 'É entrada' }));
      const salary = exceptions.getByRole('checkbox', { name: /^Conta como salário/ });
      expect(salary).not.toBeChecked();
      fireEvent.click(salary);
      await startImport();

      await screen.findByText('Saldo Livre depois');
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
      await waitFor(() => expect(fileCard('nubank.ofx').getByText('Pronto')).toBeInTheDocument());
      await startImport();

      const refuse = await screen.findByRole('radio', { name: 'É entrada' });
      expect(refuse).not.toBeChecked();
      fireEvent.click(refuse);
      expect(
        screen.getByRole('checkbox', { name: 'Conta como salário: PIX Empresa' })
      ).toBeChecked();
      expect(confirmMutate).toHaveBeenCalledTimes(1);
      await startImport();

      await screen.findByText('Saldo Livre depois');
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
      await waitFor(() => expect(fileCard('extrato.ofx').getByText('Revisar')).toBeInTheDocument());
      fireEvent.click(screen.getByRole('radio', { name: 'É entrada' }));
      fireEvent.click(screen.getByRole('checkbox', { name: /^Conta como salário/ }));
      fireEvent.click(screen.getByRole('radio', { name: 'Transferência' }));
      expect(
        screen.queryByRole('checkbox', { name: /^Conta como salário/ })
      ).not.toBeInTheDocument();
      await startImport();

      await screen.findByText('Saldo Livre depois');
      const [sent] = confirmMutate.mock.calls[0]![0].data.items;
      expect(sent).toMatchObject({ transferOf: OTHER_SIDE.transactionId });
      expect(sent).not.toHaveProperty('recurringTransactionId');
    });

    it('o primeiro arquivo do lote não repete a prévia', async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      renderPage();

      upload('extrato.ofx');
      await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
      await startImport();

      await screen.findByText('Saldo Livre depois');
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
      await waitFor(() => expect(fileCard('extrato.ofx').getByText('Revisar')).toBeInTheDocument());
      fireEvent.click(screen.getByRole('radio', { name: 'Transferência' }));
      await startImport();

      fireEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));

      await screen.findByText('Saldo Livre depois');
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
      await waitFor(() => expect(fileCard('c.ofx').getByText('Pronto')).toBeInTheDocument());
      await startImport();

      expect(await screen.findByRole('alert')).toHaveTextContent('Prévia indisponível');
      await waitFor(() => expect(fileCard('c.ofx').getByText('Importado')).toBeInTheDocument());
      expect(screen.getByText('BOX CHINA')).toBeInTheDocument();
      expect(confirmMutate).toHaveBeenCalledTimes(2);

      fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

      await screen.findByText('Saldo Livre depois');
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
      await waitFor(() => expect(fileCard('c.ofx').getByText('Pronto')).toBeInTheDocument());
      await startImport();

      await waitFor(() => expect(fileCard('c.ofx').getByText('Importado')).toBeInTheDocument());
      await waitFor(() => expect(fileCard('b.ofx').getByText('Revisar')).toBeInTheDocument());
      expect(fileCard('b.ofx').getByRole('alert')).toHaveTextContent('Apareceram novas exceções');
      expect(screen.getByText('Mercadinho')).toBeInTheDocument();
      expect(confirmMutate).toHaveBeenCalledTimes(2);
      expect(screen.queryByText('Saldo Livre depois')).not.toBeInTheDocument();

      await startImport();

      await screen.findByText('Saldo Livre depois');
      expect(confirmMutate).toHaveBeenCalledTimes(3);
      expect(confirmMutate.mock.calls[2]![0].data.items[0]).toMatchObject({
        duplicateOf: DUPLICATE_OF,
      });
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
    await waitFor(() => expect(fileCard('fatura.pdf').getByText('Pronto')).toBeInTheDocument());
    await startImport();

    await screen.findByText('Saldo Livre depois');
    expect(confirmMutate.mock.calls.map(([{ data }]) => data.accountId)).toEqual([CARD, INTER]);
  });

  it('duplo clique em Confirmar check-in confirma uma vez', async () => {
    previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
    renderPage();

    upload('extrato.ofx');
    await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    const button = await screen.findByRole('button', { name: 'Confirmar check-in' });
    fireEvent.click(button);
    fireEvent.click(button);

    await screen.findByText('Saldo Livre depois');
    expect(confirmMutate).toHaveBeenCalledTimes(1);
  });

  describe('fatura aberta', () => {
    const NUBANK_CARD = '55555555-5555-5555-5555-555555555555';
    const INTER_CARD = '66666666-6666-6666-6666-666666666666';
    const C6_CARD = '77777777-7777-7777-7777-777777777777';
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

    const openSummaryStep = async () => {
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      upload('extrato.ofx');
      await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      await screen.findByRole('button', { name: 'Confirmar check-in' });
    };

    const openBillField = (name: string) =>
      screen.getByRole('textbox', { name: `Quanto falta pagar da fatura aberta ${name}` });

    const typeOpenBill = (name: string, value: string) =>
      fireEvent.change(openBillField(name), { target: { value } });

    const confirmCheckIn = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar check-in' }));
      await screen.findByRole('heading', { name: 'Check-in concluído' });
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

      await openSummaryStep();

      expect(screen.getByRole('heading', { name: 'Faturas abertas' })).toBeInTheDocument();
      expect(screen.getAllByText('vence 02/01')).toHaveLength(3);
      expect(screen.queryByText('Crédito Antigo')).not.toBeInTheDocument();
      expect(openBillField('Crédito Nubank')).toHaveValue('');
      expect(openBillField('Crédito Nubank')).toHaveAccessibleDescription(
        /Crédito Nubank\s*vence 02\/01.*Compras desde o último fechamento\. Não some a fatura já fechada\./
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

      await openSummaryStep();

      expect(screen.queryByRole('heading', { name: 'Faturas abertas' })).not.toBeInTheDocument();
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

      await openSummaryStep();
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

      await openSummaryStep();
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

      await openSummaryStep();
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
      await waitFor(() => expect(fileCard('bom.ofx').getByText('Pronto')).toBeInTheDocument());
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      await screen.findByRole('button', { name: 'Confirmar check-in' });
      typeOpenBill('Crédito Nubank', '80000');
      typeOpenBill('Crédito Inter', '10000');
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar check-in' }));
      await waitFor(() => expect(openBillMutate).toHaveBeenCalledTimes(2));

      fireEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
      await screen.findByRole('heading', { name: 'Check-in concluído' });

      expect(openBillMutate).toHaveBeenCalledTimes(3);
      expect(openBillMutate).toHaveBeenLastCalledWith({ id: NUBANK_CARD, data: { amount: 80000 } });
      const results = within(screen.getByRole('list', { name: 'Faturas abertas informadas' }));
      expect(results.getByText(/Crédito Nubank: fatura aberta .* R\$\s800,00/)).toBeInTheDocument();
      expect(results.getByText(/Crédito Inter: fatura aberta .* R\$\s100,00/)).toBeInTheDocument();
      expect(results.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('cada campo tem nome acessível próprio, sem mudar o texto visível', async () => {
      accounts = [
        account({}),
        card(NUBANK_CARD, 'Crédito Nubank'),
        card(INTER_CARD, 'Crédito Inter'),
      ];
      renderPage();

      await openSummaryStep();

      expect(openBillField('Crédito Nubank')).not.toBe(openBillField('Crédito Inter'));
      expect(screen.getAllByText('Quanto falta pagar da fatura aberta')).toHaveLength(2);
    });
  });

  describe('caixinha', () => {
    const RESERVE = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const TRIP = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

    const savings = (id: string, name: string, currentBalance: number) =>
      account({ id, name, type: 'savings', isDefault: false, currentBalance });

    const balanceField = (name: string) =>
      screen.getByRole('textbox', { name: `Saldo bruto no banco hoje ${name}` });

    it('grava o saldo digitado e lista a conferência, com a falha em destaque', async () => {
      updateAccountMutate.mockRejectedValueOnce({ data: { error: 'Servidor indisponível' } });
      accounts = [account({}), savings(RESERVE, 'Reserva', 100000), savings(TRIP, 'Viagem', 50000)];
      previewByFile = { 'extrato.ofx': async () => ({ data: previewOf([CATEGORIZED]) }) };
      renderPage();

      upload('extrato.ofx');
      await waitFor(() => expect(fileCard('extrato.ofx').getByText('Pronto')).toBeInTheDocument());
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      const confirmButton = await screen.findByRole('button', { name: 'Confirmar check-in' });

      expect(balanceField('Reserva')).toHaveAccessibleDescription(
        'Antes do imposto de renda. Não é o valor líquido'
      );
      expect(balanceField('Reserva')).toHaveAttribute('inputmode', 'numeric');
      expect(balanceField('Reserva')).toHaveAttribute('placeholder', '0,00');
      fireEvent.change(balanceField('Reserva'), { target: { value: '120000' } });
      fireEvent.change(balanceField('Viagem'), { target: { value: '50000' } });
      expect(balanceField('Reserva')).toHaveValue('1.200,00');

      fireEvent.click(confirmButton);
      await screen.findByRole('heading', { name: 'Check-in concluído' });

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
      await waitFor(() => expect(fileCard('bom.ofx').getByText('Pronto')).toBeInTheDocument());
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      await screen.findByRole('button', { name: 'Confirmar check-in' });
      fireEvent.change(balanceField('Reserva'), { target: { value: '120000' } });
      fireEvent.change(balanceField('Viagem'), { target: { value: '50000' } });
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar check-in' }));
      await waitFor(() => expect(updateAccountMutate).toHaveBeenCalledTimes(2));

      fireEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
      await screen.findByRole('heading', { name: 'Check-in concluído' });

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
