import { parseISO } from 'date-fns';
import { describe, expect, it } from 'vitest';
import { shiftMonth, visibleYears, withYear } from './base-date-picker.helpers';

describe('shiftMonth', () => {
  it('goes back from March 31st to February', () => {
    expect(shiftMonth(parseISO('2026-03-31'), -1)).toEqual(parseISO('2026-02-01'));
  });

  it('goes forward from January 31st to February', () => {
    expect(shiftMonth(parseISO('2026-01-31'), 1)).toEqual(parseISO('2026-02-01'));
  });

  it('crosses the year boundary', () => {
    expect(shiftMonth(parseISO('2026-12-15'), 1)).toEqual(parseISO('2027-01-01'));
  });
});

describe('withYear', () => {
  it('keeps the month when the day would not exist in the new year', () => {
    expect(withYear(parseISO('2024-02-29'), 2025)).toEqual(parseISO('2025-02-01'));
  });
});

describe('visibleYears', () => {
  it('includes the displayed year even when it is past the upper bound', () => {
    expect(visibleYears(2020, 2026, 2027)).toContain(2027);
  });
});
