import type { IMutationHookMockOptions } from '@/types/hooks.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InitialConfigForm } from './initial-config.form';

const { startMutate, updateUser, toastError, start, me } = vi.hoisted(() => ({
  startMutate: vi.fn(),
  updateUser: vi.fn(),
  toastError: vi.fn(),
  start: { error: null as unknown },
  me: { firstAccess: false, fails: false },
}));

vi.mock('@/api/generated/hooks/user/user', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getUserMe: async () => {
    if (me.fails) throw new Error('offline');
    return { data: { id: 'u1', firstAccess: me.firstAccess } };
  },
  usePostUserFinancialPeriodsStart: (options: IMutationHookMockOptions) => ({
    isPending: false,
    mutate: (variables: unknown) => {
      startMutate(variables);
      if (start.error) return options.mutation.onError(start.error);
      options.mutation.onSuccess({ data: { id: 'aberto' } });
    },
  }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: toastError } }));
vi.mock('@/contexts/auth-provider', () => ({ useAuth: () => ({ updateUser }) }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ setSelectedPeriodId: vi.fn() }),
}));

const renderForm = () => {
  const onSuccess = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InitialConfigForm onSuccess={onSuccess} />
    </QueryClientProvider>
  );
  return { onSuccess };
};

const pickDay = (field: RegExp, day: RegExp) => {
  fireEvent.click(screen.getByLabelText(field));
  fireEvent.click(screen.getByRole('button', { name: day }));
  fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
};

const fillAndSubmit = () => {
  pickDay(/Início do período atual/, /, 5 de dezembro de 2026/);
  pickDay(/Fim previsto/, /28 de dezembro de 2026/);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar configurações' }));
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-17T15:00:00.000Z'));
  startMutate.mockClear();
  updateUser.mockClear();
  start.error = null;
  me.firstAccess = false;
  me.fails = false;
  toastError.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('InitialConfigForm', () => {
  it('asks for the current period instead of fixed days', () => {
    renderForm();

    expect(screen.queryByText(/Dia de (início|fim)/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Início do período atual')).toBeInTheDocument();
    expect(screen.getByLabelText('Fim previsto')).toBeInTheDocument();
  });

  it('sends the start and the exclusive expected end, then refreshes the user', async () => {
    const { onSuccess } = renderForm();

    fillAndSubmit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(startMutate).toHaveBeenCalledWith({
      data: { startDate: '2026-12-05', expectedEnd: '2026-12-29' },
    });
    expect(updateUser).toHaveBeenCalledWith({ id: 'u1', firstAccess: false });
  });

  it('moves on when the period was created but the user could not be refreshed', async () => {
    me.fails = true;
    const { onSuccess } = renderForm();

    fillAndSubmit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it('closes the form on a 409 when the first access is already finished', async () => {
    start.error = { status: 409, data: { error: 'O primeiro acesso já foi concluído' } };
    const { onSuccess } = renderForm();

    fillAndSubmit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(toastError).not.toHaveBeenCalled();
  });

  it('keeps the form on a 409 when the first access is still open', async () => {
    start.error = { status: 409, data: { error: 'O período mudou durante a operação.' } };
    me.firstAccess = true;
    const { onSuccess } = renderForm();

    fillAndSubmit();

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        'O período mudou durante a operação.',
        expect.anything()
      )
    );
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
