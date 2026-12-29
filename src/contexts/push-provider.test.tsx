import { PushProvider, usePushNotifications } from '@/contexts/push-provider';
import { toastError } from '@/lib/toast';
import type { IPushConsumerTestProps } from '@/types/hooks.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  // O efeito inicial depende de `user`: tem que ser o mesmo objeto em todo render.
  auth: { user: { id: 'user-1', name: 'Ana' } },
  onRegistered: vi.fn(),
  register: vi.fn(),
  unregister: vi.fn(),
  postDevice: vi.fn(),
  deleteDevice: vi.fn(),
}));

vi.mock('@/contexts/auth-provider', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/lib/firebase', () => ({
  getMessagingClient: vi.fn().mockResolvedValue({}),
  isPushConfigured: true,
  PUSH_FID_STORAGE_KEY: 'push_fid',
  PUSH_OPT_OUT_STORAGE_KEY: 'push_opt_out',
  VAPID_KEY: 'vapid',
}));
vi.mock('firebase/messaging', () => ({
  register: mocks.register,
  unregister: mocks.unregister,
  onRegistered: mocks.onRegistered,
  onUnregistered: () => () => {},
  onMessage: () => () => {},
}));
vi.mock('@/api/generated/hooks/notifications/notifications', () => ({
  postNotificationsDevices: mocks.postDevice,
  deleteNotificationsDevicesFid: mocks.deleteDevice,
  getGetNotificationsQueryKey: () => ['notifications'],
}));
vi.mock('@/hooks/use-push-notifications.helpers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/hooks/use-push-notifications.helpers')>()),
  registerMessagingSw: vi.fn().mockResolvedValue({}),
}));
vi.mock('@/lib/toast', () => ({ toastError: vi.fn() }));
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { success: vi.fn() }) }));

const requestPermission = vi.fn();

const stubPermission = (permission: NotificationPermission) => {
  requestPermission.mockResolvedValue(permission);
  vi.stubGlobal('Notification', { permission, requestPermission });
};

// O jsdom não tem a Permissions API.
const permissionStatus = new EventTarget();

const changePermission = async (permission: NotificationPermission) => {
  stubPermission(permission);
  await act(async () => {
    permissionStatus.dispatchEvent(new Event('change'));
  });
};

const deferred = () => {
  let resolve: () => void = () => {};
  let reject: (error: Error) => void = () => {};
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
};

const deliverFid = () => mocks.onRegistered.mock.lastCall?.[1]('fid-1');

beforeEach(() => {
  Object.defineProperty(navigator, 'permissions', {
    configurable: true,
    value: { query: vi.fn().mockResolvedValue(permissionStatus) },
  });
  stubPermission('granted');
  mocks.onRegistered.mockReturnValue(() => {});
  // Como o SDK: o FID chega pelo handler montado, não pelo retorno.
  mocks.register.mockImplementation(async () => deliverFid());
  mocks.unregister.mockResolvedValue(undefined);
  mocks.postDevice.mockResolvedValue({});
  mocks.deleteDevice.mockResolvedValue({});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  Reflect.deleteProperty(navigator, 'permissions');
});

const Consumer = ({ name }: IPushConsumerTestProps) => {
  const { status, pending, isLoading, isSyncing, isEnabled, enable, disable } =
    usePushNotifications();
  return (
    <section aria-label={name}>
      <output data-testid="status">{status}</output>
      <output data-testid="pending">{String(pending)}</output>
      <output data-testid="syncing">{String(isSyncing)}</output>
      <output data-testid="loading">{String(isLoading)}</output>
      <output data-testid="enabled">{String(isEnabled)}</output>
      <button type="button" onClick={enable}>
        enable
      </button>
      <button type="button" onClick={disable}>
        disable
      </button>
    </section>
  );
};

const mount = async () => {
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <PushProvider>
        <Consumer name="bell" />
        <Consumer name="profile" />
      </PushProvider>
    </QueryClientProvider>
  );
  await act(async () => {});
  return view;
};

const read = (name: string, field: string) =>
  within(screen.getByRole('region', { name })).getByTestId(field).textContent;

const click = async (action: 'enable' | 'disable', name = 'bell') => {
  await act(async () => {
    fireEvent.click(
      within(screen.getByRole('region', { name })).getByRole('button', { name: action })
    );
  });
};

describe('PushProvider', () => {
  it('shares one state between two consumers', async () => {
    await mount();
    expect(read('profile', 'enabled')).toBe('true');

    await click('disable');

    expect(read('profile', 'enabled')).toBe('false');
    expect(mocks.register).toHaveBeenCalledTimes(1);
  });

  it('tells both consumers which action is running', async () => {
    await mount();
    let finish: () => void = () => {};
    mocks.unregister.mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      })
    );

    await click('disable');

    expect(read('profile', 'pending')).toBe('disable');
    expect(read('profile', 'loading')).toBe('true');

    await act(async () => finish());

    expect(read('profile', 'pending')).toBe('null');
    expect(read('profile', 'loading')).toBe('false');
  });

  it('does not register again after the user turned it off', async () => {
    const { unmount } = await mount();
    await click('disable');
    unmount();
    mocks.register.mockClear();

    await mount();

    expect(mocks.register).not.toHaveBeenCalled();
    expect(read('bell', 'status')).toBe('granted');
    expect(read('bell', 'enabled')).toBe('false');
  });

  it('registers again after enabling', async () => {
    localStorage.setItem('push_opt_out', '1');
    const { unmount } = await mount();
    expect(mocks.register).not.toHaveBeenCalled();

    await click('enable');

    expect(read('profile', 'enabled')).toBe('true');
    expect(localStorage.getItem('push_opt_out')).toBeNull();

    unmount();
    mocks.register.mockClear();
    await mount();

    expect(mocks.register).toHaveBeenCalledTimes(1);
  });

  it('keeps the choice when the permission is refused', async () => {
    localStorage.setItem('push_opt_out', '1');
    stubPermission('denied');
    await mount();

    await click('enable');

    expect(localStorage.getItem('push_opt_out')).toBe('1');
  });

  it('keeps the choice when disabling fails', async () => {
    mocks.unregister.mockRejectedValue(new Error('offline'));
    await mount();

    await click('disable');

    expect(toastError).toHaveBeenCalledWith('Não foi possível desativar as notificações');
    expect(localStorage.getItem('push_opt_out')).toBeNull();
  });

  it('stays off after a reload when only the server removal fails', async () => {
    mocks.deleteDevice.mockRejectedValue(new Error('offline'));
    const { unmount } = await mount();

    await click('disable');

    expect(toastError).toHaveBeenCalledWith('Não foi possível desativar as notificações');
    expect(localStorage.getItem('push_opt_out')).toBe('1');

    unmount();
    mocks.register.mockClear();
    await mount();

    expect(mocks.register).not.toHaveBeenCalled();
  });

  it('is busy while the silent registration has no device yet', async () => {
    const post = deferred();
    mocks.postDevice.mockReturnValue(post.promise);

    await mount();

    expect(read('profile', 'syncing')).toBe('true');
    expect(read('profile', 'loading')).toBe('true');

    await act(async () => post.resolve());

    expect(read('profile', 'syncing')).toBe('false');
    expect(read('profile', 'loading')).toBe('false');
    expect(read('profile', 'enabled')).toBe('true');
  });

  it('stops syncing when the silent registration fails', async () => {
    const silent = deferred();
    mocks.register.mockReturnValue(silent.promise);
    await mount();
    expect(read('profile', 'syncing')).toBe('true');

    await act(async () => silent.reject(new Error('offline')));

    expect(read('profile', 'syncing')).toBe('false');
  });

  it('does not sync a device that is already stored', async () => {
    localStorage.setItem('push_fid', 'fid-1');
    mocks.register.mockReturnValue(deferred().promise);

    await mount();

    expect(read('profile', 'syncing')).toBe('false');
    expect(read('profile', 'enabled')).toBe('true');
  });

  it('stops syncing when the permission is blocked meanwhile', async () => {
    mocks.register.mockReturnValue(deferred().promise);
    await mount();

    await changePermission('denied');

    expect(read('profile', 'syncing')).toBe('false');
  });

  it('waits for the device registration in flight before disabling', async () => {
    const post = deferred();
    mocks.postDevice.mockReturnValue(post.promise);
    await mount();

    await click('disable');

    expect(mocks.deleteDevice).not.toHaveBeenCalled();

    await act(async () => post.resolve());

    expect(mocks.deleteDevice).toHaveBeenCalledWith('fid-1');
    expect(read('profile', 'enabled')).toBe('false');
    expect(localStorage.getItem('push_fid')).toBeNull();
  });

  it('waits for the silent registration before disabling', async () => {
    const silent = deferred();
    mocks.register.mockImplementation(() => silent.promise.then(deliverFid));
    await mount();

    await click('disable');

    expect(mocks.unregister).not.toHaveBeenCalled();

    await act(async () => silent.resolve());

    expect(mocks.deleteDevice).toHaveBeenCalledWith('fid-1');
    expect(read('profile', 'enabled')).toBe('false');
    expect(localStorage.getItem('push_fid')).toBeNull();
    expect(localStorage.getItem('push_opt_out')).toBe('1');
  });

  it('ignores a registration delivered while turned off', async () => {
    await mount();
    await click('disable');
    mocks.postDevice.mockClear();

    await act(async () => deliverFid());

    expect(mocks.postDevice).not.toHaveBeenCalled();
    expect(read('profile', 'enabled')).toBe('false');
  });

  it('keeps enabling until the device is registered', async () => {
    localStorage.setItem('push_opt_out', '1');
    const post = deferred();
    mocks.postDevice.mockReturnValue(post.promise);
    await mount();

    await click('enable');

    expect(read('profile', 'pending')).toBe('enable');
    expect(toast.success).not.toHaveBeenCalled();

    await act(async () => post.resolve());

    expect(read('profile', 'pending')).toBe('null');
    expect(read('profile', 'enabled')).toBe('true');
    expect(toast.success).toHaveBeenCalledWith('Notificações ativadas');
  });

  it('reports the error when the device cannot be registered', async () => {
    localStorage.setItem('push_opt_out', '1');
    mocks.postDevice.mockRejectedValue(new Error('offline'));
    await mount();

    await click('enable');

    expect(toastError).toHaveBeenCalledWith('Não foi possível ativar as notificações');
    expect(toast.success).not.toHaveBeenCalled();
    expect(read('profile', 'enabled')).toBe('false');
  });

  it('follows the permission unblocked in the browser', async () => {
    stubPermission('denied');
    await mount();

    await changePermission('granted');

    expect(read('profile', 'status')).toBe('granted');
    expect(read('profile', 'enabled')).toBe('true');
    expect(mocks.register).toHaveBeenCalledTimes(1);
  });

  it('follows the permission blocked in the browser', async () => {
    await mount();

    await changePermission('denied');

    expect(read('profile', 'status')).toBe('denied');
    expect(read('profile', 'enabled')).toBe('false');
  });

  it('registers once when the permission is granted while enabling', async () => {
    stubPermission('default');
    await mount();
    requestPermission.mockImplementation(async () => {
      // Sem act: o clique já está dentro de um.
      stubPermission('granted');
      permissionStatus.dispatchEvent(new Event('change'));
      return 'granted';
    });

    await click('enable');

    expect(mocks.register).toHaveBeenCalledTimes(1);
  });

  it('throws outside the provider', () => {
    expect(() => render(<Consumer name="bell" />)).toThrow(
      'usePushNotifications must be used within PushProvider'
    );
  });
});
