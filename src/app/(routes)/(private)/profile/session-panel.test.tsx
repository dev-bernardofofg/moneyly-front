import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionPanel } from './session-panel';

const mocks = vi.hoisted(() => ({ request: vi.fn(), signOut: vi.fn(), toastError: vi.fn() }));

// Só o HTTP é falso: a mutação e a pausa sem rede são as do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts/auth-provider', () => ({ useAuth: () => ({ signOut: mocks.signOut }) }));
vi.mock('@/lib/toast', () => ({ toastError: mocks.toastError }));

const renderPanel = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SessionPanel />
    </QueryClientProvider>
  );

const leave = () => screen.getByRole('button', { name: /^(Sair|Saindo…)$/ });
const leaveAll = () =>
  screen.getByRole('button', { name: /Sair de todos os dispositivos|Encerrando…/ });

const confirmLeaveAll = () => {
  fireEvent.click(leaveAll());
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
};

beforeEach(() => {
  mocks.request.mockResolvedValue({ message: 'ok' });
  mocks.signOut.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.resetAllMocks();
});

describe('SessionPanel', () => {
  it('says what each button ends', () => {
    renderPanel();

    expect(leave()).toHaveAccessibleDescription('Só deste dispositivo');
    expect(leaveAll()).toHaveAccessibleDescription('Inclusive este');
    expect(leaveAll()).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('signs out of this device', () => {
    renderPanel();

    fireEvent.click(leave());
    fireEvent.click(leaveAll());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(leave()).toHaveAttribute('aria-disabled', 'true');
    expect(leaveAll()).toHaveAttribute('aria-disabled', 'true');
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.request).not.toHaveBeenCalled();
    expect(leave()).toHaveTextContent('Saindo…');
  });

  it('asks before signing out everywhere', () => {
    renderPanel();

    fireEvent.click(leaveAll());

    const dialog = screen.getByRole('dialog', { name: 'Sair de todos os dispositivos?' });
    expect(dialog).toHaveAccessibleDescription(
      'Este dispositivo também sai. Os outros perdem o acesso em até 15 minutos, e os avisos ativados neles continuam até serem desligados lá.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mocks.request).not.toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('signs out after revoking every session', async () => {
    renderPanel();

    confirmLeaveAll();

    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledTimes(1));
    expect(mocks.request).toHaveBeenCalledTimes(1);
    expect(mocks.request.mock.calls[0][0]).toMatchObject({
      method: 'POST',
      url: '/auth/logout-all',
    });
    expect(leaveAll()).toHaveTextContent('Encerrando…');
  });

  it('keeps the session when revoking fails', async () => {
    mocks.request.mockRejectedValue(new Error('429'));
    renderPanel();

    confirmLeaveAll();

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith('Não foi possível encerrar as sessões')
    );
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(leave()).toHaveAttribute('aria-disabled', 'false');
    expect(leaveAll()).toHaveAttribute('aria-disabled', 'false');
    expect(leaveAll()).toHaveTextContent('Sair de todos');
    await waitFor(() => expect(leaveAll()).toHaveFocus());
  });

  it('fails instead of waiting when offline', async () => {
    mocks.request.mockRejectedValue(new Error('offline'));
    onlineManager.setOnline(false);
    renderPanel();

    confirmLeaveAll();

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('announces leaving this device', () => {
    renderPanel();
    const announcer = screen.getByRole('status');
    expect(announcer).toBeEmptyDOMElement();

    fireEvent.click(leave());

    expect(announcer).toHaveTextContent('Saindo…');
  });

  it('announces ending every session and clears it on failure', async () => {
    let fail = (_error: Error) => {};
    mocks.request.mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
    renderPanel();
    const announcer = screen.getByRole('status');

    confirmLeaveAll();

    await waitFor(() => expect(announcer).toHaveTextContent('Encerrando…'));
    fail(new Error('429'));
    await waitFor(() => expect(announcer).toBeEmptyDOMElement());
  });

  it('disables both while one is pending', async () => {
    mocks.request.mockReturnValue(new Promise(() => {}));
    renderPanel();

    confirmLeaveAll();

    await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(1));
    expect(leave()).toHaveAttribute('aria-disabled', 'true');
    expect(leaveAll()).toHaveAttribute('aria-disabled', 'true');
    expect(leaveAll()).toHaveAttribute('aria-busy', 'true');

    fireEvent.click(leave());
    fireEvent.click(leaveAll());

    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
