import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentMonthYear, monthOfDay, shiftMonth } from './overtime-month-navigator.helpers';

describe('shiftMonth', () => {
  it('goes from December to January of the next year', () => {
    expect(shiftMonth({ month: 12, year: 2026 }, 1)).toEqual({ month: 1, year: 2027 });
  });

  it('goes from January to December of the previous year', () => {
    expect(shiftMonth({ month: 1, year: 2027 }, -1)).toEqual({ month: 12, year: 2026 });
  });

  it('keeps the same month with delta 0', () => {
    expect(shiftMonth({ month: 6, year: 2026 }, 0)).toEqual({ month: 6, year: 2026 });
  });

  it('moves inside the same year', () => {
    expect(shiftMonth({ month: 3, year: 2026 }, 1)).toEqual({ month: 4, year: 2026 });
    expect(shiftMonth({ month: 3, year: 2026 }, -1)).toEqual({ month: 2, year: 2026 });
  });
});

describe('currentMonthYear', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reads the month in São Paulo, not in UTC', () => {
    vi.useFakeTimers();
    vi.setSystemTime('2027-01-01T01:00:00Z');
    expect(currentMonthYear()).toEqual({ month: 12, year: 2026 });
  });
});

describe('monthOfDay', () => {
  it('reads the month and year of a day', () => {
    expect(monthOfDay('2027-01-31')).toEqual({ month: 1, year: 2027 });
  });
});
