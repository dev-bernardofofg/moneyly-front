import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deleteCookie,
  deleteSessionCookie,
  getCookie,
  getCookiesByPrefix,
  setCookie,
  setSessionCookie,
} from './cookies';

const NAMES = ['auth_token', 'theme', 'flag_a', 'flag_b', 'other'];

afterEach(() => {
  NAMES.forEach((name) => deleteCookie(name));
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('cookies', () => {
  it('reads back a stored value', () => {
    setCookie('auth_token', 'abc123');

    expect(getCookie('auth_token')).toBe('abc123');
  });

  it('returns an empty string for a missing cookie', () => {
    expect(getCookie('auth_token')).toBe('');
  });

  it('does not confuse a cookie with another that only shares its start', () => {
    setCookie('auth_token_old', 'stale');

    expect(getCookie('auth_token')).toBe('');
    deleteCookie('auth_token_old');
  });

  it('round-trips values with reserved characters', () => {
    setCookie('theme', 'a b;c=d');

    expect(getCookie('theme')).toBe('a b;c=d');
  });

  it('removes a cookie', () => {
    setCookie('auth_token', 'abc123');

    deleteCookie('auth_token');

    expect(getCookie('auth_token')).toBe('');
  });

  it('drops a cookie that is already expired', () => {
    setCookie('auth_token', 'abc123', { expires: 'Sat, 01 Jan 2000 00:00:00 GMT' });

    expect(getCookie('auth_token')).toBe('');
  });

  it('keeps a cookie that lasts a few more minutes', () => {
    setCookie('auth_token', 'abc123', { expiresInMinutes: 5 });

    expect(getCookie('auth_token')).toBe('abc123');
  });

  it('lists the cookies that share a prefix', () => {
    setCookie('flag_a', '1');
    setCookie('flag_b', '2');
    setCookie('other', '3');

    expect(getCookiesByPrefix('flag_')).toEqual({ flag_a: '1', flag_b: '2' });
  });
});

describe('session cookies', () => {
  const written = () => {
    const setter = vi.spyOn(document, 'cookie', 'set');
    setSessionCookie('auth_token', 'abc123');
    return String(setter.mock.calls[0][0]);
  };

  it('scopes the cookie to the whole site and restricts cross-site sending', () => {
    const cookie = written();

    expect(cookie).toContain('auth_token=abc123');
    expect(cookie).toContain('path=/');
    expect(cookie.toLowerCase()).toContain('samesite=lax');
  });

  it('marks the cookie secure over https', () => {
    vi.stubGlobal('location', { protocol: 'https:' });

    expect(written().toLowerCase()).toContain('; secure');
  });

  it('does not mark the cookie secure over http, where the browser would drop it', () => {
    vi.stubGlobal('location', { protocol: 'http:' });

    expect(written().toLowerCase()).not.toContain('secure');
  });

  it('has no expiry, so it still ends with the browser session', () => {
    expect(written().toLowerCase()).not.toContain('expires');
  });

  it('removes the cookie from the same path it was set on', () => {
    setSessionCookie('auth_token', 'abc123');
    const setter = vi.spyOn(document, 'cookie', 'set');

    deleteSessionCookie('auth_token');

    expect(String(setter.mock.calls[0][0])).toContain('path=/');
    expect(getCookie('auth_token')).toBe('');
  });
});
