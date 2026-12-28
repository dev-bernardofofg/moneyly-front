import type {
  ICheckInBankFieldsProps,
  ICheckInLockProps,
  ICheckInWrapperProps,
  ICreateCategoryMockArgs,
  ICreateCategoryMockOptions,
  ImportPreviewItem,
} from '@/types/routes-check-in.type';
import type { Account } from '@/api/generated/types/Account';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useReducer } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckInBankFields } from './check-in-bank-fields';
import { ExceptionsCard } from './check-in-exceptions';
import { importItem, importPreview, readFile } from './check-in.fixtures';
import { checkInReducer } from './check-in.helpers';

const MARKET = { id: 'market', name: 'Mercado' };
const OTHERS = { id: 'others', name: 'Outros' };

const NO_BANK_FIELDS = {
  openBills: { cards: [], values: {}, onChange: vi.fn() },
  savings: { accounts: [], values: {}, onChange: vi.fn() },
};

const mocks = vi.hoisted(() => ({ createCategory: vi.fn() }));

vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCategories: () => ({ data: { data: [MARKET, OTHERS] } }),
  usePostCategoriesCreate: ({ mutation }: ICreateCategoryMockOptions) => ({
    isPending: false,
    mutate: (variables: ICreateCategoryMockArgs) => {
      mocks.createCategory(variables);
      mutation.onSuccess({ data: MARKET });
    },
  }),
}));

beforeEach(() => mocks.createCategory.mockReset());
afterEach(cleanup);

const NAMES = new Map([
  ['bank-a', 'Banco A'],
  ['bank-b', 'Banco B'],
]);

const UNKNOWN = importItem({
  externalId: 'unknown',
  title: 'Loja Exemplo',
  suggestedCategoryId: OTHERS.id,
  suggestionSource: 'fallback',
});
const DUPLICATE = importItem({
  externalId: 'duplicate',
  title: 'Farmácia Exemplo',
  status: 'possible_duplicate',
  duplicateOf: 'saved-1',
});
const transfer = (changes: Partial<ImportPreviewItem> = {}) =>
  importItem({
    externalId: 'transfer',
    title: 'Pix Exemplo',
    status: 'transfer',
    transferOf: { transactionId: 'saved-2', accountId: 'bank-b' },
    ...changes,
  });
const SALARY = {
  recurringTransactionId: 'salary',
  occurrenceDate: '2026-12-05T15:00:00.000Z',
  periodStart: '2026-12-05T15:00:00.000Z',
  periodEnd: '2027-01-05T15:00:00.000Z',
};

const wrapper = ({ children }: ICheckInWrapperProps) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

// Com o reducer de verdade: o contador depende do que a escolha grava.
const renderCard = (items: ImportPreviewItem[], disabled = false) => {
  const initial = [readFile('a.ofx', importPreview(items))];
  const Card = ({ disabled }: ICheckInLockProps) => {
    const [files, dispatch] = useReducer(checkInReducer, initial);
    return (
      <ExceptionsCard
        files={files}
        nameById={NAMES}
        disabled={disabled}
        bankFields={NO_BANK_FIELDS}
        onChooseCategory={(id, title, categoryId) =>
          dispatch({ type: 'categoryChosen', id, title, categoryId })
        }
        onChooseMode={(id, externalId, mode) =>
          dispatch({ type: 'modeChosen', id, externalId, mode })
        }
        onChooseSalary={(id, externalId, salary) =>
          dispatch({ type: 'salaryChosen', id, externalId, salary })
        }
      />
    );
  };
  const view = render(<Card disabled={disabled} />, { wrapper });
  return { ...view, lock: () => view.rerender(<Card disabled />) };
};

const picker = () => screen.queryByRole('button', { name: /^Categoria de/ });

// O Radix abre o menu no pointerdown, que o fireEvent.click não dispara: Enter abre igual.
const openPicker = () => fireEvent.keyDown(picker()!, { key: 'Enter' });

describe('ExceptionsCard', () => {
  it('counts the open items and stops when the suggested category is chosen on purpose', () => {
    renderCard([UNKNOWN]);

    expect(screen.getByRole('heading', { name: 'Só isto precisa de você' })).toBeInTheDocument();
    expect(screen.getByText('1 em aberto')).toBeInTheDocument();
    expect(screen.getByText('Em aberto:')).toHaveClass('sr-only');
    expect(picker()).toHaveAccessibleName('Categoria de Loja Exemplo: Escolher');

    openPicker();
    expect(screen.getByRole('menuitemradio', { name: 'Outros' })).not.toBeChecked();
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Outros' }));

    expect(screen.getByText('tudo certo')).toBeInTheDocument();
    expect(screen.getByText('Resolvido:')).toHaveClass('sr-only');
    expect(picker()).toHaveAccessibleName('Categoria de Loja Exemplo: Outros');
  });

  it('does not count a bill payment, which is not a question', () => {
    renderCard([
      DUPLICATE,
      importItem({ externalId: 'bill', status: 'bill_payment', suggestionSource: 'fallback' }),
    ]);

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('tudo certo')).toBeInTheDocument();
  });

  it('writes the day, the account and the reason in one line', () => {
    renderCard([UNKNOWN, transfer()]);

    expect(screen.getByText('04/12 · Banco A · Sem categoria')).toBeInTheDocument();
    expect(screen.getByText('04/12 · Banco A · Parece ir para Banco B')).toBeInTheDocument();
  });

  it('keeps a repeated entry linked until the user says it is another one', () => {
    renderCard([DUPLICATE]);

    const choice = within(screen.getByRole('radiogroup', { name: 'Como tratar Farmácia Exemplo' }));
    expect(choice.getByRole('radio', { name: 'É o mesmo' })).toBeChecked();
    expect(picker()).not.toBeInTheDocument();

    fireEvent.click(choice.getByRole('radio', { name: 'É outro' }));

    expect(choice.getByRole('radio', { name: 'É outro' })).toBeChecked();
    expect(picker()).toHaveAccessibleName('Categoria de Farmácia Exemplo: Mercado');
  });

  it('never marks a suggested transfer before the user answers', () => {
    renderCard([transfer()]);

    expect(screen.getAllByRole('radio')).toHaveLength(2);
    for (const option of screen.getAllByRole('radio')) expect(option).not.toBeChecked();
    expect(screen.getByText('1 em aberto')).toBeInTheDocument();
    expect(picker()).not.toBeInTheDocument();
  });

  it('shows the category only when the transfer is refused', () => {
    renderCard([transfer()]);

    fireEvent.click(screen.getByRole('radio', { name: 'É gasto' }));
    expect(picker()).toBeInTheDocument();
    expect(screen.getByText('tudo certo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Transferência' }));
    expect(screen.getByRole('radio', { name: 'Transferência' })).toBeChecked();
    expect(picker()).not.toBeInTheDocument();
  });

  it('offers income and the salary box for money that came in', () => {
    renderCard([transfer({ type: 'income', salaryOf: SALARY })]);
    expect(screen.getByText('04/12 · Banco A · Parece vir de Banco B')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'É entrada' }));
    const salary = screen.getByRole('checkbox', { name: 'Conta como salário: Pix Exemplo' });
    fireEvent.click(salary);
    expect(salary).toHaveAccessibleDescription('conta no período de 05/12 a 04/01');

    fireEvent.click(screen.getByRole('radio', { name: 'Transferência' }));
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('creates a category from the menu, with the focus on the name', () => {
    renderCard([UNKNOWN]);

    openPicker();
    fireEvent.click(screen.getByRole('menuitem', { name: '+ Nova categoria' }));
    const name = screen.getByRole('textbox', { name: 'Nova categoria para Loja Exemplo' });
    expect(name).toHaveFocus();
    fireEvent.change(name, { target: { value: 'Presentes' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(mocks.createCategory).toHaveBeenCalledExactlyOnceWith({ data: { name: 'Presentes' } });
    expect(picker()).toHaveAccessibleName('Categoria de Loja Exemplo: Mercado');
    expect(picker()).toHaveFocus();
  });

  it('gives the focus back to the category button when creating is cancelled', () => {
    renderCard([UNKNOWN]);

    openPicker();
    fireEvent.click(screen.getByRole('menuitem', { name: '+ Nova categoria' }));
    const cancel = screen.getByRole('button', { name: 'Cancelar' });
    cancel.focus();
    fireEvent.click(cancel);

    expect(picker()).toHaveFocus();
  });

  it('locks the choices while busy', () => {
    renderCard([DUPLICATE, UNKNOWN], true);

    for (const option of screen.getAllByRole('radio')) expect(option).toBeDisabled();
    expect(picker()).toBeDisabled();
  });

  it('locks a new category being typed while busy', () => {
    const { lock } = renderCard([UNKNOWN]);
    openPicker();
    fireEvent.click(screen.getByRole('menuitem', { name: '+ Nova categoria' }));
    const name = screen.getByRole('textbox', { name: 'Nova categoria para Loja Exemplo' });
    fireEvent.change(name, { target: { value: 'Presentes' } });

    lock();
    fireEvent.keyDown(name, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(name).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Criar' })).toBeDisabled();
    expect(mocks.createCategory).not.toHaveBeenCalled();
  });

  it('leaves the screen when there is nothing to review or to fill', () => {
    renderCard([importItem()]);

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});

const bankFields = (changes: Partial<ICheckInBankFieldsProps> = {}): ICheckInBankFieldsProps => ({
  openBills: {
    cards: [
      {
        accountId: 'card-b',
        name: 'Cartão B',
        dueDate: '2027-01-07T15:00:00.000Z',
        amount: 45000,
        informedAt: '2026-11-30T15:00:00.000Z',
      },
    ],
    values: {},
    onChange: vi.fn(),
  },
  savings: {
    accounts: [{ id: 'box', name: 'Reserva', type: 'savings', currentBalance: 120000 } as Account],
    values: { box: '1.250,00' },
    onChange: vi.fn(),
  },
  disabled: false,
  ...changes,
});

describe('CheckInBankFields', () => {
  it('shows when the open bill is due and the last value informed', () => {
    const fields = bankFields();
    render(<CheckInBankFields {...fields} />);

    const input = screen.getByRole('textbox', { name: 'Fatura aberta Cartão B' });
    expect(input).toHaveAccessibleDescription(
      /^vence 07\/01 informado R\$\s450,00 em 30\/11 Compras desde o último fechamento\. Não some a fatura já fechada\.$/
    );
    fireEvent.change(input, { target: { value: '50000' } });
    expect(fields.openBills.onChange).toHaveBeenCalledExactlyOnceWith('card-b', '500,00');
  });

  it('shows the estimate of a savings account', () => {
    render(<CheckInBankFields {...bankFields()} />);

    const input = screen.getByRole('textbox', { name: 'Reserva, saldo bruto' });
    expect(input).toHaveValue('1.250,00');
    expect(input).toHaveAccessibleDescription(
      /^estimado R\$\s1\.200,00 Antes do imposto de renda\. Não é o valor líquido$/
    );
  });

  it('comes alone in the card when there is nothing to review', () => {
    const { openBills, savings } = bankFields();
    render(
      <ExceptionsCard
        files={[]}
        nameById={NAMES}
        disabled
        bankFields={{ openBills, savings }}
        onChooseCategory={vi.fn()}
        onChooseMode={vi.fn()}
        onChooseSalary={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'Nada para revisar' })).toBeInTheDocument();
    expect(screen.getByText('tudo certo')).toBeInTheDocument();
    for (const input of screen.getAllByRole('textbox')) expect(input).toBeDisabled();
  });
});
