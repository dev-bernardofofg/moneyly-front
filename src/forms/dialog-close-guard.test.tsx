import { BaseDialog } from '@/components/portals/base-dialog';
import type { Account } from '@/api/generated/types/Account';
import type { Category, RecurringTransaction, TransactionListItem } from '@/api/generated';
import type { IMutationMockOptions } from '@/types/forms.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdjustPeriodForm } from './adjust-period.form';
import { ClosePeriodForm } from './close-period.form';
import { UpsertAccountForm } from './upsert-account.form';
import { UpsertCategoryForm } from './upsert-category.form';
import { UpsertCompanyForm } from './upsert-company.form';
import { UpsertOvertimeForm } from './upsert-overtime.form';
import { UpsertTransactionRecurringForm } from './upsert-transaction-recurring.form';
import { UpsertTransactionForm } from './upsert-transaction.form';
import { UpsertTransferForm } from './upsert-transfer.form';

vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostCategoriesCreate: ({ mutation }: IMutationMockOptions) => ({
    isPending: false,
    mutate: () => mutation.onSuccess(),
  }),
  useGetCategoriesHidden: () => ({ data: { data: [] }, isLoading: false }),
  usePutCategoriesShowId: () => ({ isPending: false, mutate: vi.fn() }),
}));

// Os forms de período só precisam do refresh depois de salvar, que aqui não acontece.
vi.mock('@/hooks/use-period-change', () => ({ usePeriodChange: () => vi.fn() }));

const DATE = '2026-10-05T03:00:00.000Z';
const account = {
  id: 'conta',
  name: 'Inter',
  type: 'checking',
  openingBalance: 1000,
  openingBalanceDate: DATE,
  closingDay: null,
  dueDay: null,
  creditLimit: null,
  cdiPercent: null,
} as Account;
const category = { id: 'categoria', name: 'Mercado' } as Category;
const company = { id: 'empresa', name: 'Acme', hourlyRate: 5000 };
const overtimeRecord = {
  id: 'hora',
  companyId: 'empresa',
  description: 'Deploy',
  startTime: DATE,
  endTime: DATE,
};
const recurring = {
  id: 'recorrente',
  type: 'expense',
  title: 'Aluguel',
  amount: 100000,
  categoryId: 'categoria',
  frequency: 'monthly',
  dayOfMonth: 5,
} as RecurringTransaction;
const transaction = {
  id: 'transacao',
  type: 'expense',
  title: 'Padaria',
  amount: 2500,
  category: 'categoria',
  date: DATE,
  tags: [],
} as unknown as TransactionListItem;

const FORMS = [
  ['ajustar período', <AdjustPeriodForm key="1" startDate={DATE} expectedEnd={DATE} />],
  ['fechar período', <ClosePeriodForm key="2" startDate={DATE} />],
  ['conta nova', <UpsertAccountForm key="3" />],
  ['conta existente', <UpsertAccountForm key="4" account={account} />],
  ['categoria', <UpsertCategoryForm key="5" />],
  ['empresa', <UpsertCompanyForm key="6" />],
  ['hora extra', <UpsertOvertimeForm key="7" />],
  ['recorrente', <UpsertTransactionRecurringForm key="8" />],
  ['transação', <UpsertTransactionForm key="9" />],
  ['transferência', <UpsertTransferForm key="10" />],
  ['categoria existente', <UpsertCategoryForm key="11" category={category} />],
  ['empresa existente', <UpsertCompanyForm key="12" company={company as never} />],
  [
    'hora extra existente',
    <UpsertOvertimeForm key="13" overtimeRecord={overtimeRecord as never} />,
  ],
  [
    'recorrente existente',
    <UpsertTransactionRecurringForm key="14" recurringTransaction={recurring} />,
  ],
  ['transação existente', <UpsertTransactionForm key="15" transaction={transaction} />],
] as const;

const nativeConfirm = vi.fn(() => false);

const openDialog = (form: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
  render(
    <QueryClientProvider client={client}>
      <BaseDialog trigger={<button>Abrir</button>} title="Formulário">
        {form}
      </BaseDialog>
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
};

const pressEscape = () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

// A pergunta aberta esconde o formulário da árvore de acessibilidade.
const nameInput = () => screen.getByRole('textbox', { hidden: true });

const openEditedDialog = () => {
  openDialog(<UpsertCategoryForm />);
  fireEvent.input(nameInput(), { target: { value: 'Mercado' } });
};

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  nativeConfirm.mockClear();
  vi.stubGlobal('confirm', nativeConfirm);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('aviso de alterações não salvas', () => {
  it.each(FORMS)('fecha sem perguntar o formulário intocado: %s', async (_, form) => {
    openDialog(form);

    pressEscape();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('pede confirmação depois de digitar, sem o aviso do navegador', () => {
    openEditedDialog();

    pressEscape();

    expect(screen.getByRole('alertdialog', { name: 'Descartar alterações?' })).toBeInTheDocument();
    expect(nameInput()).toHaveValue('Mercado');
    expect(nativeConfirm).not.toHaveBeenCalled();
  });

  it('volta ao que foi digitado ao continuar editando', async () => {
    openEditedDialog();
    nameInput().focus();
    pressEscape();
    expect(screen.getByRole('button', { name: 'Continuar editando' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar editando' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(screen.getByRole('dialog', { name: 'Formulário' })).toBeInTheDocument();
    expect(nameInput()).toHaveValue('Mercado');
    await waitFor(() => expect(nameInput()).toHaveFocus());
  });

  it('devolve o foco ao campo mesmo quando o clique fora já o tirou de lá', async () => {
    openEditedDialog();
    nameInput().focus();
    screen.getByRole('dialog').focus();
    pressEscape();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar editando' }));

    await waitFor(() => expect(nameInput()).toHaveFocus());
  });

  it('volta ao campo da data quando o clique fora fecha também o calendário', async () => {
    openDialog(<UpsertTransferForm />);
    fireEvent.input(screen.getByLabelText('Valor'), { target: { value: '1000' } });
    const datePicker = screen.getByRole('button', { name: /^Data: / });
    datePicker.focus();
    fireEvent.click(datePicker);
    screen.getByRole('button', { name: 'Mês anterior' }).focus();
    // O Radix só passa a ouvir o clique fora no ciclo seguinte à abertura.
    await new Promise((resolve) => setTimeout(resolve));

    const overlay = screen.getByRole('dialog', { name: 'Formulário' }).previousElementSibling!;
    fireEvent.pointerDown(overlay, { button: 0 });
    fireEvent.click(overlay);
    fireEvent.click(await screen.findByRole('button', { name: 'Continuar editando' }));

    await waitFor(() => expect(datePicker).toHaveFocus());
  });

  it('trata Esc na pergunta como continuar editando', async () => {
    openEditedDialog();
    pressEscape();

    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(screen.getByRole('dialog', { name: 'Formulário' })).toBeInTheDocument();
  });

  it('fecha tudo ao descartar e abre limpo depois', async () => {
    openEditedDialog();
    pressEscape();

    fireEvent.click(screen.getByRole('button', { name: 'Descartar' }));

    const trigger = await screen.findByRole('button', { name: 'Abrir' });
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Formulário' })).toBeInTheDocument();
    expect(nameInput()).toHaveValue('');
  });

  it('some com a pergunta quando quem controla o dialog o fecha', async () => {
    const renderControlled = (open: boolean) => (
      <QueryClientProvider client={new QueryClient()}>
        <BaseDialog trigger={<button>Abrir</button>} title="Formulário" open={open}>
          <UpsertCategoryForm />
        </BaseDialog>
      </QueryClientProvider>
    );
    const { rerender } = render(renderControlled(true));
    fireEvent.input(nameInput(), { target: { value: 'Mercado' } });
    pressEscape();

    rerender(renderControlled(false));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    rerender(renderControlled(true));

    expect(screen.getByRole('dialog', { name: 'Formulário' })).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('fecha sem perguntar depois de salvar', async () => {
    openEditedDialog();

    fireEvent.submit(nameInput().closest('form')!);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
