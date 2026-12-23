import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from './middleware';

const ORIGIN = 'http://localhost:3000';

const run = (path: string, headers: Record<string, string> = {}) =>
  middleware(new NextRequest(`${ORIGIN}${path}`, { headers }));

const SIGNED_IN = { cookie: 'auth_token=abc' };

const redirectTarget = (response: Response) => {
  const location = response.headers.get('location');
  if (!location) return null;
  const url = new URL(location);
  return `${url.pathname}${url.search}`;
};

describe('signed-out visitor', () => {
  it('is sent to sign-in from a private page, remembering where they were going', () => {
    const response = run('/transactions?month=2026-12');

    expect(redirectTarget(response)).toBe('/auth?next=%2Ftransactions%3Fmonth%3D2026-12');
  });

  it.each(['/dashboard', '/check-in', '/card-bills', '/profile'])(
    'cannot open the private page %s',
    (path) => {
      expect(redirectTarget(run(path))).toContain('/auth?next=');
    }
  );

  it('is sent to sign-in from the home page', () => {
    expect(redirectTarget(run('/'))).toBe('/auth');
  });

  it('is sent to sign-in from a page that is not on any list, so new pages start private', () => {
    expect(redirectTarget(run('/brand-new-page'))).toContain('/auth?next=');
  });

  it.each([
    '/manifest.json',
    '/sw.js',
    '/firebase-messaging-sw.js',
    '/firebase-sdk/firebase-app-compat.js',
    '/browserconfig.xml',
  ])('can still fetch the public file %s', (path) => {
    expect(redirectTarget(run(path))).toBeNull();
  });

  it('can open the sign-in page', () => {
    expect(redirectTarget(run('/auth'))).toBeNull();
  });
});

describe('signed-in user', () => {
  it('is sent to the dashboard from the home page', () => {
    expect(redirectTarget(run('/', SIGNED_IN))).toBe('/dashboard');
  });

  it('is sent to the dashboard from the sign-in page', () => {
    expect(redirectTarget(run('/auth', SIGNED_IN))).toBe('/dashboard');
  });

  it('can open a private page', () => {
    expect(redirectTarget(run('/overtime', SIGNED_IN))).toBeNull();
  });

  it('is recognized by a bearer header too', () => {
    expect(redirectTarget(run('/', { authorization: 'Bearer abc' }))).toBe('/dashboard');
  });
});
