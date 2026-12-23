import { afterEach, describe, expect, it, vi } from 'vitest';

const loadEnv = () => {
  vi.resetModules();
  return import('./env');
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('env', () => {
  it('exposes the public variables when both are set', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:5000');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'client-id');

    const { env } = await loadEnv();

    expect(env).toEqual({
      NEXT_PUBLIC_API_URL: 'http://localhost:5000',
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: 'client-id',
    });
  });

  it('names the variable that is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:5000');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', '');

    await expect(loadEnv()).rejects.toThrow('NEXT_PUBLIC_GOOGLE_CLIENT_ID');
  });
});
