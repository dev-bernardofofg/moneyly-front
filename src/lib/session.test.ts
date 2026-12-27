import type { ILocationStub } from '@/types/lib.type';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getMessagingClient: vi.fn(),
  unregister: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
  PUSH_FID_STORAGE_KEY: 'push_fid',
  getMessagingClient: mocks.getMessagingClient,
}));
vi.mock('firebase/messaging', () => ({ unregister: mocks.unregister }));

import { endExpiredSession } from './session';

const messaging = { app: 'messaging' };
let locationStub: ILocationStub;

beforeEach(() => {
  locationStub = { href: '' };
  vi.stubGlobal('location', locationStub);
  document.cookie = 'auth_token=old-access';
  document.cookie = 'refresh_token=refresh-1';
  localStorage.setItem('auth_user', '{"id":"user-1"}');
  localStorage.setItem('push_fid', 'device-1');
  mocks.getMessagingClient.mockResolvedValue(messaging);
  mocks.unregister.mockResolvedValue(undefined);
});

afterEach(() => {
  document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  document.cookie = 'refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('endExpiredSession', () => {
  it('clears the credentials and sends the user to the sign-in page', async () => {
    await endExpiredSession();

    expect(document.cookie).not.toContain('auth_token');
    expect(document.cookie).not.toContain('refresh_token');
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(locationStub.href).toBe('/auth');
  });

  it('unregisters the device from push before leaving the page', async () => {
    let hrefWhenUnregistering = '';
    mocks.unregister.mockImplementation(async () => {
      hrefWhenUnregistering = locationStub.href;
    });

    await endExpiredSession();

    expect(mocks.unregister).toHaveBeenCalledWith(messaging);
    expect(hrefWhenUnregistering).toBe('');
    expect(localStorage.getItem('push_fid')).toBeNull();
  });

  it('does not touch push when the device was never registered', async () => {
    localStorage.removeItem('push_fid');

    await endExpiredSession();

    expect(mocks.getMessagingClient).not.toHaveBeenCalled();
    expect(locationStub.href).toBe('/auth');
  });

  it('still signs out when the push unregistration fails', async () => {
    mocks.unregister.mockRejectedValue(new Error('offline'));

    await endExpiredSession();

    expect(localStorage.getItem('push_fid')).toBeNull();
    expect(locationStub.href).toBe('/auth');
  });

  it('does not wait forever for a push unregistration that never answers', async () => {
    vi.useFakeTimers();
    mocks.unregister.mockReturnValue(new Promise(() => {}));

    const ending = endExpiredSession();
    await vi.advanceTimersByTimeAsync(10_000);
    await ending;

    expect(locationStub.href).toBe('/auth');
  });
});
