import { describe, expect, it } from 'vitest';
import { describePayment } from './overtime-payment.helpers';

const NEXT_PAYMENT = {
  date: '2027-01-05T03:00:00.000Z',
  salary: 500000,
  overtime: 120000,
  total: 620000,
};

const DECEMBER = { month: 12, year: 2026 };

const NEXT_NOTE = {
  kind: 'next',
  date: '2027-01-05',
  salary: 500000,
  overtime: 120000,
  total: 620000,
};

describe('describePayment', () => {
  it('next payment in january for december seen on december 29', () => {
    const note = describePayment({
      viewed: DECEMBER,
      nextPayment: NEXT_PAYMENT,
      today: '2026-12-29',
    });

    expect(note).toEqual({ ...NEXT_NOTE, daysLeft: 7 });
  });

  it('still the next payment on january 2', () => {
    const note = describePayment({
      viewed: DECEMBER,
      nextPayment: NEXT_PAYMENT,
      today: '2027-01-02',
    });

    expect(note).toEqual({ ...NEXT_NOTE, daysLeft: 3 });
  });

  it('later month enters the following salary', () => {
    const note = describePayment({
      viewed: { month: 1, year: 2027 },
      nextPayment: NEXT_PAYMENT,
      today: '2027-01-02',
    });

    expect(note).toEqual({ kind: 'entry', hasEntered: false, salaryMonth: 2 });
  });

  it('earlier month already entered', () => {
    const note = describePayment({
      viewed: { month: 11, year: 2026 },
      nextPayment: NEXT_PAYMENT,
      today: '2026-12-29',
    });

    expect(note).toEqual({ kind: 'entry', hasEntered: true, salaryMonth: 12 });
  });

  it('without forecast, current and previous month are still to enter', () => {
    const notes = [DECEMBER, { month: 11, year: 2026 }].map((viewed) =>
      describePayment({ viewed, nextPayment: null, today: '2026-12-29' })
    );

    expect(notes).toEqual([
      { kind: 'entry', hasEntered: false, salaryMonth: 1 },
      { kind: 'entry', hasEntered: false, salaryMonth: 12 },
    ]);
  });

  it('without forecast, older months already entered', () => {
    const note = describePayment({
      viewed: { month: 10, year: 2026 },
      nextPayment: null,
      today: '2026-12-29',
    });

    expect(note).toEqual({ kind: 'entry', hasEntered: true, salaryMonth: 11 });
  });
});
