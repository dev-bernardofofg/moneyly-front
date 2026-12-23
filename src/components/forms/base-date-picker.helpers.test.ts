import { describe, expect, it } from 'vitest';
import { shiftMonth, visibleYears, withYear } from './base-date-picker.helpers';

describe('shiftMonth', () => {
  it('goes back from March 31st to February', () => {
    expect(shiftMonth(new Date(2026, 2, 31), -1)).toEqual(new Date(2026, 1, 1));
  });

  it('goes forward from January 31st to February', () => {
    expect(shiftMonth(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 1));
  });

  it('crosses the year boundary', () => {
    expect(shiftMonth(new Date(2026, 11, 15), 1)).toEqual(new Date(2027, 0, 1));
  });
});

describe('withYear', () => {
  it('keeps the month when the day would not exist in the new year', () => {
    expect(withYear(new Date(2024, 1, 29), 2025)).toEqual(new Date(2025, 1, 1));
  });
});

describe('visibleYears', () => {
  it('includes the displayed year even when it is past the upper bound', () => {
    expect(visibleYears(2020, 2026, 2027)).toContain(2027);
  });
});
