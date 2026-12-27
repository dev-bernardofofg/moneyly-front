import { transferQueryKeys } from '@/api/transfer-query-keys';
import type { Mutation } from '@/types/api.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TransfersSection } from './transfers-section';

const captured = vi.hoisted(() => ({ remove: undefined as Mutation | undefined }));

vi.mock('@/api/generated/hooks/transfers/transfers', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetTransfers: () => ({ data: { data: [] }, isLoading: false }),
  useDeleteTransfersId: (options: Mutation) => {
    captured.remove = options;
    return { mutate: vi.fn(), isPending: false };
  },
}));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({ selectedPeriodId: 'period' }),
}));
vi.mock('@/hooks/use-accounts', () => ({ useAccounts: () => ({ nameById: new Map() }) }));
vi.mock('@/forms/upsert-transfer.form', () => ({ UpsertTransferForm: () => null }));

afterEach(cleanup);

describe('TransfersSection', () => {
  it('refreshes what a new transfer refreshes when one is removed', () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
    render(
      <QueryClientProvider client={client}>
        <TransfersSection />
      </QueryClientProvider>
    );

    captured.remove!.mutation.onSuccess(null as never);

    const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(transferQueryKeys());
  });
});
