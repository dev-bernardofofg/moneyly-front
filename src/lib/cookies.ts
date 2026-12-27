import type { CookieOptions } from '@/types/lib.type';
import { addMinutes } from 'date-fns';
import { minutesInDay } from 'date-fns/constants';

const isBrowser = typeof window !== 'undefined';

export const getCookie = (name: string): string => {
  if (!isBrowser) return '';

  const cookies = document.cookie.split('; ');
  const cookie = cookies.find((row) => row.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.split('=')[1]) : '';
};

export const setCookie = (name: string, value: string, options: CookieOptions = {}): void => {
  if (!isBrowser) return;

  let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;

  if (options.expiresInMinutes) {
    const date = addMinutes(Date.now(), options.expiresInMinutes);
    cookieString += `; expires=${date.toUTCString()}`;
  } else if (options.expires) {
    if (typeof options.expires === 'number') {
      const date = addMinutes(Date.now(), options.expires * minutesInDay);
      cookieString += `; expires=${date.toUTCString()}`;
    } else if (options.expires instanceof Date) {
      cookieString += `; expires=${options.expires.toUTCString()}`;
    } else {
      cookieString += `; expires=${options.expires}`;
    }
  }

  if (options.path) cookieString += `; path=${options.path}`;
  if (options.domain) cookieString += `; domain=${options.domain}`;
  if (options.secure) cookieString += '; secure';
  if (options.sameSite) cookieString += `; samesite=${options.sameSite}`;

  document.cookie = cookieString;
};

export const deleteCookie = (name: string, path?: string, domain?: string): void => {
  if (!isBrowser) return;

  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT${
    path ? `; path=${path}` : ''
  }${domain ? `; domain=${domain}` : ''}`;
};

export const setSessionCookie = (name: string, value: string): void => {
  const options: CookieOptions = { path: '/', sameSite: 'lax' };
  // Secure em http puro (rede local) faria o navegador descartar o cookie e o login não fecharia.
  if (isBrowser && location.protocol === 'https:') options.secure = true;
  setCookie(name, value, options);
};

export const deleteSessionCookie = (name: string): void => {
  deleteCookie(name, '/');
};

export const getCookiesByPrefix = (prefix: string): Record<string, string> => {
  if (!isBrowser) return {};

  const cookies = document.cookie.split('; ');
  const result: Record<string, string> = {};
  cookies.forEach((row) => {
    if (row.startsWith(prefix)) {
      const [name, value] = row.split('=');
      result[name] = decodeURIComponent(value || '');
    }
  });
  return result;
};
