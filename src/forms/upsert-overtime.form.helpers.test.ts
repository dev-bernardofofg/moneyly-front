import { describe, expect, it } from 'vitest';
import type { OvertimeRecord } from '@/api/generated';
import { calcHours, toOvertimeFormValues } from './upsert-overtime.form.helpers';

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

describe('toOvertimeFormValues', () => {
  const RECORD = {
    companyId: 'company-1',
    description: null,
    startTime: '2026-09-10T21:00:00.000Z',
    endTime: '2026-09-11T00:30:00.000Z',
  } as unknown as OvertimeRecord;

  it('splits the shift into the business day and the start and end times', () => {
    expect(toOvertimeFormValues(RECORD)).toEqual({
      companyId: 'company-1',
      description: '',
      date: '2026-09-10',
      start: '18:00',
      end: '21:30',
    });
  });

  it('keeps the description of the record', () => {
    expect(toOvertimeFormValues({ ...RECORD, description: 'Plantão' }).description).toBe('Plantão');
  });
});
