import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useIdempotencyKey } from './use-idempotency-key';

describe('useIdempotencyKey', () => {
  it('keeps the key while the same values are sent again', () => {
    const { result } = renderHook(() => useIdempotencyKey());

    const first = result.current.keyFor({ amount: 100, title: 'Mercado' });
    const retry = result.current.keyFor({ amount: 100, title: 'Mercado' });

    expect(retry).toBe(first);
  });

  it('opens a new key when the values change', () => {
    const { result } = renderHook(() => useIdempotencyKey());

    const first = result.current.keyFor({ amount: 100 });
    const edited = result.current.keyFor({ amount: 200 });

    expect(edited).not.toBe(first);
  });

  it('uses a new key for the same values after the send succeeded', () => {
    const { result } = renderHook(() => useIdempotencyKey());
    const first = result.current.keyFor({ amount: 100 });

    act(() => result.current.renew());

    expect(result.current.keyFor({ amount: 100 })).not.toBe(first);
  });
});
