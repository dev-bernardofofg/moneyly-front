import type { User } from '@/api/generated';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './auth-provider';

const mocks = vi.hoisted(() => ({
  postAuthLogout: vi.fn(),
  deleteNotificationsDevicesFid: vi.fn(),
  releasePushSubscription: vi.fn(),
}));

vi.mock('@/api/generated/hooks/auth/auth', () => ({ postAuthLogout: mocks.postAuthLogout }));
vi.mock('@/api/generated/hooks/notifications/notifications', () => ({
  deleteNotificationsDevicesFid: mocks.deleteNotificationsDevicesFid,
}));
vi.mock('@/lib/firebase', () => ({ PUSH_FID_STORAGE_KEY: 'push_fid' }));
vi.mock('@/lib/session', () => ({ releasePushSubscription: mocks.releasePushSubscription }));

const ana = { id: 'user-1', name: 'Ana' } as User;
const bia = { id: 'user-2', name: 'Bia' } as User;

const clearCookie = (name: string) => {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
};

const storedUser = () => JSON.parse(localStorage.getItem('auth_user') as string);

const Consumer = () => {
  const { user, token, setAuth, updateUser, signOut } = useAuth();
  let userName = 'anonymous';
  if (user) userName = user.name;
  let tokenText = 'none';
  if (token) tokenText = token;

  return (
    <>
      <output data-testid="user">{userName}</output>
      <output data-testid="token">{tokenText}</output>
      <output data-testid="google">{String(user?.googleId)}</output>
      <button
        type="button"
        onClick={() =>
          setAuth({
            data: { user: ana, accessToken: 'access-1', refreshToken: 'refresh-1' },
          } as Parameters<typeof setAuth>[0])
        }
      >
        sign in
      </button>
      <button type="button" onClick={() => updateUser(ana)}>
        refresh
      </button>
      <button type="button" onClick={() => updateUser(bia)}>
        rename
      </button>
      <button type="button" onClick={() => void signOut()}>
        sign out
      </button>
    </>
  );
};

const renderProvider = () =>
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );

let assign: ReturnType<typeof vi.fn>;

beforeEach(() => {
  assign = vi.fn();
  vi.stubGlobal('location', { assign });
  mocks.postAuthLogout.mockResolvedValue(undefined);
  mocks.deleteNotificationsDevicesFid.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  clearCookie('auth_token');
  clearCookie('refresh_token');
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('AuthProvider session restore', () => {
  it('starts signed out when nothing is stored', () => {
    renderProvider();

    expect(screen.getByTestId('user')).toHaveTextContent('anonymous');
    expect(screen.getByTestId('token')).toHaveTextContent('none');
  });

  it('restores the user and token of a previous visit', () => {
    localStorage.setItem('auth_user', JSON.stringify(ana));
    document.cookie = 'auth_token=access-0';

    renderProvider();

    expect(screen.getByTestId('user')).toHaveTextContent('Ana');
    expect(screen.getByTestId('token')).toHaveTextContent('access-0');
  });

  it('drops a stored user when both session cookies are gone', () => {
    localStorage.setItem('auth_user', JSON.stringify(ana));

    renderProvider();

    expect(screen.getByTestId('user')).toHaveTextContent('anonymous');
    expect(localStorage.getItem('auth_user')).toBeNull();
  });

  it('discards a corrupted stored user instead of crashing', () => {
    localStorage.setItem('auth_user', '{not json');
    document.cookie = 'auth_token=access-0';

    renderProvider();

    expect(screen.getByTestId('user')).toHaveTextContent('anonymous');
    expect(localStorage.getItem('auth_user')).toBeNull();
  });
});

describe('AuthProvider sign in', () => {
  it('shows the user and keeps both tokens for the next visit', () => {
    renderProvider();

    fireEvent.click(screen.getByText('sign in'));

    expect(screen.getByTestId('user')).toHaveTextContent('Ana');
    expect(screen.getByTestId('token')).toHaveTextContent('access-1');
    expect(storedUser()).toEqual(ana);
    expect(document.cookie).toContain('auth_token=access-1');
    expect(document.cookie).toContain('refresh_token=refresh-1');
  });

  it('keeps the new profile after an update', () => {
    renderProvider();
    fireEvent.click(screen.getByText('sign in'));

    fireEvent.click(screen.getByText('rename'));

    expect(screen.getByTestId('user')).toHaveTextContent('Bia');
    expect(storedUser()).toEqual(bia);
  });
});

describe('AuthProvider profile refresh', () => {
  const linked = { id: 'user-1', name: 'Ana', googleId: 'g-1' };

  // O GET /user/me não devolve googleId.
  it.each([
    ['keeps the Google link of the same person', 'user-1', 'g-1'],
    ['does not hand the Google link to someone else', 'user-9', undefined],
  ])('%s', (_, storedId, googleId) => {
    localStorage.setItem('auth_user', JSON.stringify({ ...linked, id: storedId }));
    document.cookie = 'auth_token=access-0';
    renderProvider();

    fireEvent.click(screen.getByText('refresh'));

    expect(screen.getByTestId('google')).toHaveTextContent(String(googleId));
    expect(storedUser().googleId).toBe(googleId);
  });
});

describe('AuthProvider sign out', () => {
  const signInStored = () => {
    localStorage.setItem('auth_user', JSON.stringify(ana));
    localStorage.setItem('push_fid', 'device-1');
    localStorage.setItem('moneyly_selected_period', 'period-1');
    document.cookie = 'auth_token=access-1';
    document.cookie = 'refresh_token=refresh-1';
  };

  it('clears the whole session and reloads on the sign-in page', async () => {
    signInStored();
    renderProvider();

    fireEvent.click(screen.getByText('sign out'));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/auth'));
    expect(mocks.postAuthLogout).toHaveBeenCalledWith({ refreshToken: 'refresh-1' });
    expect(mocks.deleteNotificationsDevicesFid).toHaveBeenCalledWith('device-1');
    expect(document.cookie).not.toContain('auth_token');
    expect(document.cookie).not.toContain('refresh_token');
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(localStorage.getItem('push_fid')).toBeNull();
    expect(localStorage.getItem('moneyly_selected_period')).toBeNull();
  });

  it('releases the push subscription and forgets the dismissed checklist', async () => {
    signInStored();
    localStorage.setItem('moneyly:setup-checklist-dismissed', '1');
    renderProvider();

    fireEvent.click(screen.getByText('sign out'));

    await waitFor(() => expect(assign).toHaveBeenCalled());
    expect(mocks.releasePushSubscription).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('moneyly:setup-checklist-dismissed')).toBeNull();
  });

  it('keeps the credentials until the server calls have finished', async () => {
    signInStored();
    let cookieDuringLogout = '';
    mocks.postAuthLogout.mockImplementation(async () => {
      cookieDuringLogout = document.cookie;
    });
    renderProvider();

    fireEvent.click(screen.getByText('sign out'));

    await waitFor(() => expect(assign).toHaveBeenCalled());
    expect(cookieDuringLogout).toContain('auth_token=access-1');
  });

  it('signs out locally even when the server calls fail', async () => {
    signInStored();
    mocks.postAuthLogout.mockRejectedValue(new Error('offline'));
    mocks.deleteNotificationsDevicesFid.mockRejectedValue(new Error('offline'));
    renderProvider();

    fireEvent.click(screen.getByText('sign out'));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/auth'));
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(document.cookie).not.toContain('auth_token');
  });

  it('revokes once when signOut is called twice', async () => {
    signInStored();
    renderProvider();

    fireEvent.click(screen.getByText('sign out'));
    fireEvent.click(screen.getByText('sign out'));

    await waitFor(() => expect(assign).toHaveBeenCalled());
    expect(mocks.postAuthLogout).toHaveBeenCalledTimes(1);
    expect(mocks.deleteNotificationsDevicesFid).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('skips the server calls when there is no refresh token or push device', async () => {
    renderProvider();

    fireEvent.click(screen.getByText('sign out'));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/auth'));
    expect(mocks.postAuthLogout).not.toHaveBeenCalled();
    expect(mocks.deleteNotificationsDevicesFid).not.toHaveBeenCalled();
  });
});

describe('useAuth', () => {
  it('refuses to be used outside the provider', () => {
    const silence = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Consumer />)).toThrow('useAuth must be used within AuthProvider');

    silence.mockRestore();
  });
});
