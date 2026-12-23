import { describe, expect, it } from 'vitest';
import { calendarYears, suggestExpectedLastDay } from './period.form.helpers';

describe('suggestExpectedLastDay', () => {
  it('suggests the same day one month later', () => {
    expect(suggestExpectedLastDay('2026-12-15')).toBe('2027-01-15');
  });

  it('stops at the end of a shorter month', () => {
    expect(suggestExpectedLastDay('2027-01-31')).toBe('2027-02-28');
  });
});

describe('calendarYears', () => {
  it('reaches the next year, so a December close can pick January', () => {
    expect(calendarYears('2026-12-20')).toEqual({ fromYear: 2021, toYear: 2027 });
  });
});
