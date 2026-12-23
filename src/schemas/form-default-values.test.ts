import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getUpsertOvertimeDefaultValues } from './overtime.schema';
import { getTransferDefaultValues } from './transfer.schema';
import { getUpsertTransactionDefaultValues } from './transaction.schema';

const MONDAY = '2026-10-05T15:00:00.000Z';
const TUESDAY = '2026-10-06T15:00:00.000Z';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe.each([
  ['transaction', getUpsertTransactionDefaultValues],
  ['transfer', getTransferDefaultValues],
  ['overtime', getUpsertOvertimeDefaultValues],
])('%s form default date', (_name, getDefaults) => {
  it('is the day the form is opened, not the day the app was loaded', () => {
    vi.setSystemTime(MONDAY);
    expect(getDefaults().date).toBe('2026-10-05');

    vi.setSystemTime(TUESDAY);
    expect(getDefaults().date).toBe('2026-10-06');
  });
});
