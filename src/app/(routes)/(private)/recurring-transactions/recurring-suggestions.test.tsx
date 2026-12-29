import type { RecurringSuggestion } from '@/api/generated';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import { queryClient } from '@/contexts';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RecurringSuggestions } from './recurring-suggestions';
import { useRecurringSuggestions } from './recurring-suggestions.action';

const mocks = vi.hoisted(() => ({ request: vi.fn(), success: vi.fn(), error: vi.fn() }));

// Só o HTTP é falso: pendência, erro e releitura são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ nameById: new Map([['a1', 'Banco Exemplo']]) }),
}));
vi.mock('@/forms/upsert-transaction-recurring.form', () => ({
  UpsertTransactionRecurringForm: () => <p>formulário de recorrente</p>,
}));

const BATCH_URL = '/recurring-transactions/from-suggestions';
const SUGGESTIONS_URL = '/recurring-transactions/suggestions';

const suggestion = (overrides: Partial<RecurringSuggestion>): RecurringSuggestion => ({
  key: 'aluguel exemplo',
  type: 'expense',
  title: 'Aluguel Exemplo',
  amount: 150000,
  minAmount: 150000,
  maxAmount: 150000,
  categoryId: 'c1',
  accountId: 'a1',
  frequency: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  occurrences: 2,
  lastDate: '2026-11-05T03:00:00.000Z',
  isMissing: false,
  isSuggested: true,
  ...overrides,
});

const RENT = suggestion({});
const CLASS = suggestion({
  key: 'aula exemplo',
  title: 'Aula Exemplo',
  amount: 4000,
  frequency: 'weekly',
  dayOfMonth: null,
  dayOfWeek: 1,
  occurrences: 4,
});
const GYM = suggestion({
  key: 'academia exemplo',
  title: 'Academia Exemplo',
  amount: 9000,
  isMissing: true,
  isSuggested: false,
});

let listed: RecurringSuggestion[] = [];
let postBatch: () => Promise<unknown>;

const answer = async (config: AxiosRequestConfig) => {
  if (config.url === SUGGESTIONS_URL) return { data: listed };
  if (config.url === BATCH_URL) return postBatch();
  return { data: [] };
};

const Harness = () => {
  const action = useRecurringSuggestions();
  if (action.hasError) return <button onClick={action.retry}>falhou</button>;
  if (action.isLoading) return <p>carregando</p>;
  return (
    <>
      <RecurringSuggestions {...action} />
      <output>{action.chosen.map(({ title, amount }) => `${title}=${amount}`).join(';')}</output>
    </>
  );
};

const renderList = async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <Harness />
    </QueryClientProvider>
  );
  await screen.findByRole('heading', { level: 2 });
};

const box = (title: string) => screen.getByRole('checkbox', { name: title });
const registerButton = () => screen.getByRole('button', { name: /^Cadastrar (\d+ )?marcada/ });
const chosen = () => screen.getByRole('status').textContent;
const editAmount = (title: string, value: string) => {
  fireEvent.click(screen.getByRole('button', { name: `Editar valor de ${title}` }));
  const field = screen.getByRole('textbox', { name: `Valor de ${title}` });
  fireEvent.change(field, { target: { value } });
  fireEvent.keyDown(field, { key: 'Enter' });
};
const batches = () =>
  mocks.request.mock.calls
    .map(([config]) => config as AxiosRequestConfig)
    .filter(({ url }) => url === BATCH_URL)
    .map(({ data }) => data.items as Record<string, unknown>[]);
const refuse = (error: string) => () => Promise.reject({ data: { error } });
const register = async (times: number) => {
  fireEvent.click(registerButton());
  await waitFor(() => expect(batches()).toHaveLength(times));
  await waitFor(() => expect(registerButton()).not.toHaveAttribute('aria-busy', 'true'));
};

beforeEach(() => {
  queryClient.setDefaultOptions({ queries: { retry: false } });
  listed = [RENT, CLASS, GYM];
  postBatch = async () => ({ data: [{}, {}] });
  mocks.request.mockImplementation(answer);
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.resetAllMocks();
});

describe('recurring suggestions', () => {
  it('starts with what the API suggests checked, and says why and when', async () => {
    await renderList();

    expect(
      screen.getByRole('heading', { name: 'Achei 3 que se repetem nos seus lançamentos' })
    ).toBeInTheDocument();
    expect(box('Aluguel Exemplo')).toBeChecked();
    expect(box('Aula Exemplo')).toBeChecked();
    expect(box('Academia Exemplo')).not.toBeChecked();
    expect(box('Academia Exemplo')).toHaveAccessibleDescription(
      '2 meses, mas não veio em dezembro'
    );
    expect(screen.getByText('toda segunda')).toBeInTheDocument();
    expect(registerButton()).toHaveTextContent('Cadastrar 2 marcadas');
    expect(chosen()).toBe('Aluguel Exemplo=150000;Aula Exemplo=4000');
  });

  it('checks and unchecks, and keeps the choice on a new reading', async () => {
    await renderList();

    fireEvent.click(box('Aula Exemplo'));
    fireEvent.click(box('Academia Exemplo'));
    listed = [suggestion({ occurrences: 3 }), CLASS, GYM];
    await act(() => queryClient.invalidateQueries());

    await waitFor(() =>
      expect(box('Aluguel Exemplo')).toHaveAccessibleDescription('3 meses seguidos')
    );
    expect(box('Aula Exemplo')).not.toBeChecked();
    expect(box('Academia Exemplo')).toBeChecked();
    expect(chosen()).toBe('Aluguel Exemplo=150000;Academia Exemplo=9000');
  });

  it('has nothing to send with none checked', async () => {
    await renderList();

    fireEvent.click(box('Aluguel Exemplo'));
    fireEvent.click(box('Aula Exemplo'));

    expect(registerButton()).toHaveTextContent('Cadastrar marcadas');
    expect(registerButton()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(registerButton());
    expect(batches()).toHaveLength(0);
  });

  it('leaves the button focusable when only unchecked ones are left', async () => {
    postBatch = async () => {
      listed = [GYM];
      return { data: [{}, {}] };
    };
    await renderList();
    registerButton().focus();

    await register(1);

    await waitFor(() => expect(registerButton()).toHaveTextContent('Cadastrar marcadas'));
    expect(registerButton()).toBeEnabled();
    expect(registerButton()).toHaveFocus();
  });

  it('sends the checked ones at once, with the edited amount and one key each', async () => {
    await renderList();

    editAmount('Aluguel Exemplo', '1600,00');
    expect(chosen()).toBe('Aluguel Exemplo=160000;Aula Exemplo=4000');
    await register(1);

    const [items] = batches();
    expect(items).toEqual([
      {
        key: 'aluguel exemplo',
        type: 'expense',
        title: 'Aluguel Exemplo',
        amount: 160000,
        categoryId: 'c1',
        accountId: 'a1',
        frequency: 'monthly',
        dayOfMonth: 5,
        lastDate: '2026-11-05T03:00:00.000Z',
        idempotencyKey: expect.any(String),
      },
      {
        key: 'aula exemplo',
        type: 'expense',
        title: 'Aula Exemplo',
        amount: 4000,
        categoryId: 'c1',
        accountId: 'a1',
        frequency: 'weekly',
        dayOfWeek: 1,
        lastDate: '2026-11-05T03:00:00.000Z',
        idempotencyKey: expect.any(String),
      },
    ]);
    expect(items![0]!.idempotencyKey).not.toBe(items![1]!.idempotencyKey);
  });

  it('keeps marks, amounts and keys after an error; a new amount gets a new key', async () => {
    postBatch = refuse('Já existe uma recorrente de "Aula Exemplo".');
    await renderList();
    fireEvent.click(box('Academia Exemplo'));
    editAmount('Aluguel Exemplo', '1600,00');

    await register(1);
    expect(mocks.error).toHaveBeenCalledWith(
      'Já existe uma recorrente de "Aula Exemplo".',
      expect.anything()
    );
    expect(chosen()).toBe('Aluguel Exemplo=160000;Aula Exemplo=4000;Academia Exemplo=9000');
    await register(2);
    editAmount('Aluguel Exemplo', '1700,00');
    await register(3);

    const [first, again, changed] = batches().map((items) =>
      items.map(({ idempotencyKey }) => idempotencyKey)
    );
    expect(again).toEqual(first);
    expect(changed![0]).not.toBe(first![0]);
    expect(changed!.slice(1)).toEqual(first!.slice(1));
  });

  it('reads again after a 409, so what is already registered leaves the list', async () => {
    postBatch = () => {
      listed = [CLASS, GYM];
      return Promise.reject({ status: 409, data: { error: 'Já existe' } });
    };
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    await renderList();

    fireEvent.click(registerButton());

    await waitFor(() =>
      expect(screen.queryByRole('checkbox', { name: 'Aluguel Exemplo' })).not.toBeInTheDocument()
    );
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    for (const key of recurringDataQueryKeys()) expect(keys).toContainEqual(key);
    invalidate.mockRestore();
  });

  it('keeps the list as it is after another error', async () => {
    postBatch = () => Promise.reject({ status: 500, data: { error: 'falhou' } });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    await renderList();

    await register(1);

    expect(invalidate).not.toHaveBeenCalled();
    invalidate.mockRestore();
  });

  it('says why the whole batch was refused, not just that the data is invalid', async () => {
    postBatch = () =>
      Promise.reject({
        data: {
          error: 'Dados de validação inválidos',
          details: [{ field: 'items', message: 'Envie no máximo 50 itens.', code: 'too_big' }],
        },
      });
    await renderList();

    await register(1);

    expect(mocks.error).toHaveBeenCalledWith('Envie no máximo 50 itens.', expect.anything());
  });

  it('locks everything while sending, without sending twice', async () => {
    let finish = () => {};
    postBatch = () =>
      new Promise((resolve) => {
        finish = () => resolve({ data: [{}, {}] });
      });
    await renderList();

    fireEvent.click(registerButton());

    await waitFor(() => expect(registerButton()).toHaveAttribute('aria-busy', 'true'));
    expect(registerButton()).toHaveAttribute('aria-disabled', 'true');
    expect(registerButton()).toHaveAccessibleName(/, salvando$/);
    screen.getAllByRole('checkbox').forEach((item) => expect(item).toBeDisabled());
    expect(screen.queryByRole('button', { name: /Editar valor/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cadastrar à mão' })).toBeDisabled();
    fireEvent.click(registerButton());
    expect(batches()).toHaveLength(1);

    await act(async () => finish());
  });

  it('toasts, refreshes and frees the keys on success', async () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    await renderList();

    await register(1);

    expect(mocks.success).toHaveBeenCalledWith('2 recorrentes cadastradas');
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    for (const key of recurringDataQueryKeys()) expect(keys).toContainEqual(key);
    // Removida a recorrente, a sugestão volta: a chave antiga devolveria o registro apagado.
    await register(2);
    const [first, second] = batches();
    expect(second![0]!.idempotencyKey).not.toBe(first![0]!.idempotencyKey);
    invalidate.mockRestore();
  });

  it('forgets the choices of what was sent and keeps those of the rest', async () => {
    postBatch = refuse('falhou');
    await renderList();
    await register(1);

    editAmount('Aluguel Exemplo', '1600,00');
    fireEvent.click(box('Academia Exemplo'));
    editAmount('Aula Exemplo', '45,00');
    fireEvent.click(box('Aula Exemplo'));
    postBatch = async () => ({ data: [{}, {}] });
    await register(2);

    await waitFor(() => expect(box('Academia Exemplo')).not.toBeChecked());
    expect(box('Aluguel Exemplo')).toBeChecked();
    expect(box('Aula Exemplo')).not.toBeChecked();
    expect(chosen()).toBe('Aluguel Exemplo=150000');
    fireEvent.click(box('Aula Exemplo'));
    expect(chosen()).toBe('Aluguel Exemplo=150000;Aula Exemplo=4500');
    editAmount('Aula Exemplo', '40,00');
    await register(3);

    const [first, , third] = batches();
    expect(third![1]!.idempotencyKey).toBe(first![1]!.idempotencyKey);
  });

  it('opens the full form to register by hand', async () => {
    await renderList();

    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar à mão' }));

    expect(screen.getByRole('dialog', { name: 'Nova recorrente' })).toBeInTheDocument();
    expect(screen.getByText('formulário de recorrente')).toBeInTheDocument();
  });

  it('tells a failed reading apart and tries again', async () => {
    let isDown = true;
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === SUGGESTIONS_URL && isDown) throw new Error('down');
      return answer(config);
    });
    render(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    );
    expect(screen.getByText('carregando')).toBeInTheDocument();

    const failed = await screen.findByRole('button', { name: 'falhou' });
    isDown = false;
    fireEvent.click(failed);

    expect(await screen.findByRole('checkbox', { name: 'Aluguel Exemplo' })).toBeInTheDocument();
  });
});
