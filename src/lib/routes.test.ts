import { describe, expect, it } from 'vitest';
import { getSafeRedirect } from './routes';

describe('getSafeRedirect', () => {
  it('keeps an internal path with its query', () => {
    expect(getSafeRedirect('/transactions?month=2026-12')).toBe('/transactions?month=2026-12');
  });

  it.each([
    null,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
  ])('sends %j to the dashboard', (next) => {
    expect(getSafeRedirect(next)).toBe('/dashboard');
  });

  it('does not send the user back to the sign-in page', () => {
    expect(getSafeRedirect('/auth?next=/profile')).toBe('/dashboard');
  });
});
