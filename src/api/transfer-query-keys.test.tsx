import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { getGetOverviewMoneyFlowQueryKey } from '@/api/generated/hooks/overview/overview';
import { getGetTransfersQueryKey } from '@/api/generated/hooks/transfers/transfers';
import { transferQueryKeys } from '@/api/transfer-query-keys';
import { describe, expect, it } from 'vitest';

describe('transferQueryKeys', () => {
  it('covers the transfers, the money flow and the free balance', () => {
    expect(transferQueryKeys()).toEqual([
      getGetTransfersQueryKey(),
      getGetOverviewMoneyFlowQueryKey(),
      ...freeBalanceQueryKeys(),
    ]);
  });
});
