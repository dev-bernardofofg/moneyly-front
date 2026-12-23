import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { useUpsertDialog } from './use-upsert-dialog';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const Schema = z.object({ date: z.string() });
type Values = z.infer<typeof Schema>;

const wrapper = ({ children }: PropsWithChildren) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe('useUpsertDialog reset after saving', () => {
  it('goes back to the defaults of the moment, not the ones from when the form mounted', () => {
    const onSaved = vi.fn();
    const { result, rerender } = renderHook(
      ({ date }: { date: string }) =>
        useUpsertDialog<Values>({
          schema: Schema,
          defaultValues: { date },
          invalidateKeys: [],
          errorFields: ['date'],
          successMessage: { create: 'ok', update: 'ok' },
          onSaved,
        }),
      { wrapper, initialProps: { date: '2026-10-05' } }
    );

    rerender({ date: '2026-10-06' });
    act(() => result.current.onCreated());

    expect(result.current.form.getValues('date')).toBe('2026-10-06');
  });
});
