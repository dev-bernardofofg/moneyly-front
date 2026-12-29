import { describe, expect, it } from 'vitest';
import type { Company, OvertimeRecord } from '@/api/generated';
import {
  calcHours,
  companyOptions,
  previewAmount,
  previewRate,
  toOvertimeFormValues,
} from './upsert-overtime.form.helpers';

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

const company = (id: string, name: string, hourlyRate: number): Company => ({
  id,
  userId: 'user-1',
  name,
  hourlyRate,
  isActive: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
});

const SAVED = {
  companyId: 'company-1',
  company: { id: 'company-1', name: 'Oficina Marés' },
  hourlyRateSnapshot: 3500,
} as unknown as OvertimeRecord;

describe('previewRate', () => {
  it('uses the frozen rate while the company does not change', () => {
    const expected = { rate: 3500, isFrozen: true };

    expect(
      previewRate({
        record: SAVED,
        company: company('company-1', 'Oficina Marés', 4200),
        companyId: 'company-1',
      })
    ).toEqual(expected);
    expect(previewRate({ record: SAVED, companyId: 'company-1' })).toEqual(expected);
  });

  it('uses the current rate of the new company', () => {
    expect(
      previewRate({
        record: SAVED,
        company: company('company-2', 'Ateliê Cambuí', 4200),
        companyId: 'company-2',
      })
    ).toEqual({ rate: 4200, isFrozen: false });
  });

  it('has no rate without a company', () => {
    expect(previewRate({ companyId: '' })).toBeNull();
  });
});

describe('previewAmount', () => {
  it('rounds hours to two decimals before the amount', () => {
    expect(previewAmount(calcHours('2026-09-10', '18:00', '22:05')!, 3500)).toBe(14280);
  });
});

describe('companyOptions', () => {
  const ACTIVE = [company('company-2', 'Ateliê Cambuí', 4200)];
  const ACTIVE_OPTION = { label: 'Ateliê Cambuí', value: 'company-2' };

  it('adds the removed company only to its own record', () => {
    expect(companyOptions({ companies: ACTIVE, record: SAVED.company })).toEqual([
      ACTIVE_OPTION,
      { label: 'Oficina Marés (removida)', value: 'company-1' },
    ]);
    expect(companyOptions({ companies: ACTIVE })).toEqual([ACTIVE_OPTION]);
    expect(
      companyOptions({ companies: ACTIVE, record: { id: 'company-2', name: 'Ateliê Cambuí' } })
    ).toEqual([ACTIVE_OPTION]);
  });

  it('offers only the record company, unlabelled, without the list', () => {
    expect(companyOptions({ companies: null, record: SAVED.company })).toEqual([
      { label: 'Oficina Marés', value: 'company-1' },
    ]);
    expect(companyOptions({ companies: null })).toEqual([]);
  });
});
