import type { SubscriptionCandidate } from '@/api/generated/types/SubscriptionCandidate';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionRow } from './subscription-candidates';

const { convertMutate, mutationOptions } = vi.hoisted(() => ({
  convertMutate: vi.fn(),
  mutationOptions: {
    current: undefined as
      | { mutation?: { onSuccess?: (response: { data: { nextExecution: string } }) => void } }
      | undefined,
  },
}));

vi.mock(
  '@/api/generated/hooks/recurring-transactions/recurring-transactions',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    usePostRecurringTransactionsFromSubscription: (options: typeof mutationOptions.current) => {
      mutationOptions.current = options;
      return { isPending: false, mutate: convertMutate };
    },
  })
);
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const candidate: SubscriptionCandidate = {
  title: 'Netflix',
  categoryId: 'category-1',
  categoryName: 'Lazer',
  averageAmount: 5590,
  occurrences: 3,
  cadence: 'monthly',
  firstDate: '2026-08-05T03:00:00.000Z',
  lastDate: '2026-10-05T03:00:00.000Z',
  nextEstimatedDate: '2026-11-05T03:00:00.000Z',
  monthlyCost: 5590,
};

const renderRow = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SubscriptionRow candidate={candidate} />
    </QueryClientProvider>
  );

const convert = () => {
  fireEvent.click(screen.getByRole('button', { name: /Converter em recorrente/ }));
  return convertMutate.mock.calls.at(-1)![0].data.idempotencyKey as string;
};

beforeEach(() => convertMutate.mockClear());

afterEach(cleanup);

describe('SubscriptionRow idempotency key', () => {
  it('sends a key with the conversion', () => {
    renderRow();

    expect(convert().length).toBeGreaterThan(0);
  });

  it('sends the same key when the conversion is clicked again before it succeeds', () => {
    renderRow();

    const first = convert();
    const second = convert();

    expect(second).toBe(first);
  });

  it('sends a new key after a conversion succeeded', () => {
    renderRow();
    const first = convert();

    act(() =>
      mutationOptions.current?.mutation?.onSuccess?.({
        data: { nextExecution: '2026-11-05T03:00:00.000Z' },
      })
    );

    expect(convert()).not.toBe(first);
  });
});
