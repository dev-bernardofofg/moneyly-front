import { describe, expect, it } from 'vitest';
import { calcHours } from './upsert-overtime.form.helpers';

describe('calcHours', () => {
  it('counts the hours between start and end', () => {
    expect(calcHours('2026-09-10', '18:00', '21:30')).toBe(3.5);
  });

  it('counts a shift that ends after midnight', () => {
    expect(calcHours('2026-09-10', '22:00', '02:00')).toBe(4);
  });

  it.each([
    ['', '18:00', '21:00'],
    ['2026-09-10', '', '21:00'],
    ['2026-09-10', '18:00', ''],
    ['2026-09-10', '18:00', '18:00'],
  ])('has no duration for incomplete or empty input (%j, %j, %j)', (date, start, end) => {
    expect(calcHours(date, start, end)).toBeNull();
  });
});
