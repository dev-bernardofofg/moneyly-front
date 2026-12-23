import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerMessagingSw } from './use-push-notifications.helpers';

vi.mock('@/lib/firebase', () => ({ messagingSwUrl: () => '/firebase-messaging-sw.js?k=1' }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('registerMessagingSw', () => {
  it('registers the messaging worker apart from the PWA worker', async () => {
    const registration = {} as ServiceWorkerRegistration;
    const register = vi.fn().mockResolvedValue(registration);
    vi.stubGlobal('navigator', { serviceWorker: { register } });

    await expect(registerMessagingSw()).resolves.toBe(registration);

    expect(register).toHaveBeenCalledWith('/firebase-messaging-sw.js?k=1', {
      scope: '/firebase-cloud-messaging-push-scope',
    });
  });
});
