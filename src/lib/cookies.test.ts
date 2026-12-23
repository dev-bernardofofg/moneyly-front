import { afterEach, describe, expect, it } from 'vitest';
import { deleteCookie, getCookie, getCookiesByPrefix, setCookie } from './cookies';

const NAMES = ['auth_token', 'theme', 'flag_a', 'flag_b', 'other'];

afterEach(() => {
  NAMES.forEach((name) => deleteCookie(name));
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
