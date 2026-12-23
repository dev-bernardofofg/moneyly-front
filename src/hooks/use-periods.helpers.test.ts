import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import type { Period } from '@/types/period.type';
import { describe, expect, it } from 'vitest';
import { effectivePeriodId, toPeriod } from './use-periods.helpers';

const period = (id: string, isCurrent = false): Period => ({
  id,
  label: id,
  startDate: '2026-12-05T03:00:00.000Z',
  endDate: '2027-01-05T03:00:00.000Z',
  transactionCount: 0,
  isCurrent,
});

describe('toPeriod', () => {
  it('keeps what the API sent', () => {
    const summary = {
      id: 'p1',
      label: 'Dezembro',
      startDate: '2026-12-05T03:00:00.000Z',
      endDate: '2027-01-05T03:00:00.000Z',
      transactionCount: 7,
      isCurrent: true,
    } as FinancialPeriodSummary;

    expect(toPeriod(summary)).toEqual(summary);
  });

  it('fills the optional fields the API left out', () => {
    const summary = {
      id: 'p1',
      startDate: '2026-12-05T03:00:00.000Z',
      endDate: '2027-01-05T03:00:00.000Z',
    } as FinancialPeriodSummary;

    expect(toPeriod(summary)).toMatchObject({ label: '', transactionCount: 0, isCurrent: false });
  });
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
