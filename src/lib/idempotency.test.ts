import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateIdempotencyKey } from './idempotency';

afterEach(() => vi.unstubAllGlobals());

describe('generateIdempotencyKey', () => {
  it('returns a different key on every call', () => {
    expect(generateIdempotencyKey()).not.toBe(generateIdempotencyKey());
  });

  it('stays within the 128 characters the API accepts', () => {
    expect(generateIdempotencyKey().length).toBeLessThanOrEqual(128);
  });

  it('falls back to a non-empty key where crypto.randomUUID does not exist', () => {
    vi.stubGlobal('crypto', {});

    const key = generateIdempotencyKey();

    expect(key.length).toBeGreaterThan(0);
    expect(key).not.toBe(generateIdempotencyKey());
  });
});
