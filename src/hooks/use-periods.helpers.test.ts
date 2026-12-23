import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import { describe, expect, it } from 'vitest';
import { effectivePeriodId } from './use-periods.helpers';

const period = (id: string, isCurrent = false): FinancialPeriodSummary => ({
  id,
  label: id,
  startDate: '2026-12-05T03:00:00.000Z',
  endDate: '2027-01-05T03:00:00.000Z',
  transactionCount: 0,
  isCurrent,
});

describe('effectivePeriodId', () => {
  it('keeps the stored choice while that period still exists', () => {
    expect(effectivePeriodId([period('a'), period('b', true)], 'a')).toBe('a');
  });

  it('falls back to the current period when the stored one is gone', () => {
    expect(effectivePeriodId([period('a'), period('b', true)], 'removed')).toBe('b');
    expect(effectivePeriodId([period('a'), period('b', true)], null)).toBe('b');
  });

  it('falls back to the first period when none is current', () => {
    expect(effectivePeriodId([period('a'), period('b')], null)).toBe('a');
  });

  it('keeps the stored choice while the list is still empty', () => {
    expect(effectivePeriodId([], 'a')).toBe('a');
    expect(effectivePeriodId([], null)).toBeNull();
  });
});
