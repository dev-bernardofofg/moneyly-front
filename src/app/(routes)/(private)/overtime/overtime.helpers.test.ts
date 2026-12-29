import { describe, expect, it } from 'vitest';
import type { Company } from '@/api/generated/types/Company';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { averageOf, describeComparison, describeGaugeSummary } from './overtime-summary.helpers';
import {
  buildHistory,
  buildShiftMonth,
  companySlices,
  defaultDay,
  formatHoursShort,
  historyWindow,
  isRemovedCompany,
  monthKey,
  pageOfDay,
  recordDay,
  recordsOfMonth,
  totalAmount,
  totalMinutes,
} from './overtime.helpers';

const TODAY = '2026-12-29';
const DECEMBER = { month: 12, year: 2026 };
const NOVEMBER = { month: 11, year: 2026 };
const STUDIO = { id: 'studio', name: 'Estúdio Farol' };
const ATELIER = { id: 'atelier', name: 'Ateliê Cambuí' };

const shift = (day: string, minutes: number, extra: Partial<OvertimeRecord> = {}) => {
  const [year, month] = day.split('-').map(Number);
  const record: OvertimeRecord = {
    id: `${day}-${minutes}`,
    userId: 'user',
    companyId: STUDIO.id,
    description: null,
    startTime: `${day}T15:00:00Z`,
    endTime: `${day}T16:00:00Z`,
    hoursWorked: (minutes / 60).toFixed(2),
    hourlyRateSnapshot: 3000,
    amount: minutes * 50,
    month,
    year,
    transactionId: null,
    createdAt: `${day}T16:00:00Z`,
    updatedAt: `${day}T16:00:00Z`,
    company: STUDIO,
    ...extra,
  };
  return record;
};

const company = (id: string, isActive = true): Company => ({
  id,
  userId: 'user',
  name: id,
  hourlyRate: 3000,
  isActive,
  createdAt: '2026-01-01T12:00:00Z',
  updatedAt: '2026-01-01T12:00:00Z',
});

describe('figures of a list of shifts', () => {
  it('formats short hours', () => {
    expect([2970, 2040, 45, 0, 65].map(formatHoursShort)).toEqual([
      '49h30',
      '34h',
      '0h45',
      '0h',
      '1h05',
    ]);
  });

  it('adds minutes and cents', () => {
    const records = [shift('2026-12-01', 20), shift('2026-12-02', 20), shift('2026-12-03', 20)];

    expect(totalMinutes(records)).toBe(60);
    expect(totalAmount(records)).toBe(3000);
  });

  it('keeps a late shift in its month', () => {
    const late = shift('2026-11-30', 60, { startTime: '2026-12-01T01:00:00Z' });

    expect(recordDay(late)).toBe('2026-11-30');
    expect(recordsOfMonth([late], NOVEMBER)).toEqual([late]);
    expect(recordsOfMonth([late], DECEMBER)).toEqual([]);
    expect(monthKey({ month: 1, year: 2027 })).toBe('2027-01');
  });
});

describe('history window', () => {
  it('ends the window on the current month', () => {
    const months = historyWindow(DECEMBER, DECEMBER);

    expect(months.map(monthKey)).toEqual([
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(historyWindow({ month: 5, year: 2026 }, DECEMBER)).toEqual(months);
  });

  it('ends the window on an older or future viewed month', () => {
    const older = historyWindow({ month: 1, year: 2026 }, DECEMBER).map(monthKey);
    const future = historyWindow({ month: 2, year: 2027 }, DECEMBER).map(monthKey);

    expect([older[0], older[7], older.length]).toEqual(['2025-06', '2026-01', 8]);
    expect([future[0], future[7], future.length]).toEqual(['2026-07', '2027-02', 8]);
  });

  it('splits the records by month, in the order of the window', () => {
    const november = shift('2026-11-10', 60);
    const december = shift('2026-12-10', 60);

    expect(buildHistory([december, november], [NOVEMBER, DECEMBER])).toEqual([
      { monthYear: NOVEMBER, records: [november] },
      { monthYear: DECEMBER, records: [december] },
    ]);
  });

  it('ignores months without shifts in the average', () => {
    const records = [shift('2026-09-01', 600), shift('2026-11-01', 910), shift('2026-12-01', 60)];
    const history = buildHistory(records, historyWindow(DECEMBER, DECEMBER));

    expect(averageOf(history, DECEMBER)).toEqual({ minutes: 750, months: 2 });
    expect(averageOf(history, NOVEMBER)).toEqual({ minutes: 330, months: 2 });
  });

  it('has no average with a single other month', () => {
    const records = [shift('2026-11-01', 600), shift('2026-12-01', 60)];
    const history = buildHistory(records, historyWindow(DECEMBER, DECEMBER));

    expect(averageOf(history, DECEMBER)).toBeNull();
  });
});

describe('gauge summary', () => {
  it('takes the record from the whole history', () => {
    const records = [shift('2025-09-01', 4740), shift('2026-12-01', 2970)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER })).toEqual({
      fill: 2970 / 4740,
      caption: '63% do seu maior mês (set de 2025, 79h)',
    });
  });

  it('omits the year of a record in the viewed year', () => {
    const records = [shift('2026-09-01', 4740), shift('2026-12-01', 2970)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER }).caption).toBe(
      '63% do seu maior mês (set, 79h)'
    );
  });

  it('celebrates the biggest month, even when tied', () => {
    const records = [shift('2026-09-01', 600), shift('2026-12-01', 600)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER })).toEqual({
      fill: 1,
      caption: 'Seu maior mês até agora',
    });
  });

  it('never says 100% below the record', () => {
    const records = [shift('2026-09-01', 6000), shift('2026-12-01', 5985)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER }).caption).toMatch(/^99% /);
  });

  it('cites the most recent of two other months tied at the top', () => {
    const records = [shift('2026-09-01', 600), shift('2026-10-01', 600), shift('2026-12-01', 300)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER }).caption).toBe(
      '50% do seu maior mês (out, 10h)'
    );
  });

  it('never says 0% with hours done', () => {
    const records = [shift('2026-09-01', 6000), shift('2026-12-01', 1)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER }).caption).toMatch(/^1% /);
  });

  it('hides the percentage with a single month', () => {
    const records = [shift('2026-12-01', 600)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER })).toEqual({ fill: 1, caption: null });
  });

  it('hides the percentage when the viewed month is empty', () => {
    const records = [shift('2026-09-01', 600), shift('2026-10-01', 300)];

    expect(describeGaugeSummary({ records, viewed: DECEMBER })).toEqual({ fill: 0, caption: null });
    expect(describeGaugeSummary({ records: [], viewed: DECEMBER })).toEqual({
      fill: 0,
      caption: null,
    });
  });
});

describe('comparison with the previous month', () => {
  const compare = (records: OvertimeRecord[], viewed = DECEMBER, today = TODAY) =>
    describeComparison({ records, viewed, today });

  it('compares up to today in the current month', () => {
    const records = [shift('2026-11-29', 60), shift('2026-11-30', 600), shift('2026-12-05', 720)];

    expect(compare(records)).toEqual({
      pill: { direction: 'up', tone: 'good', text: '11h a mais que novembro até aqui' },
      note: null,
    });
  });

  it('takes the whole previous month when it is shorter than today', () => {
    const records = [shift('2026-11-30', 120), shift('2026-12-31', 60)];

    expect(compare(records, DECEMBER, '2026-12-31').pill).toEqual({
      direction: 'down',
      tone: 'bad',
      text: '1h a menos que novembro até aqui',
    });
  });

  it('compares whole months in the past', () => {
    const records = [shift('2026-10-01', 60), shift('2026-11-30', 3180)];

    expect(compare(records, NOVEMBER).pill).toEqual({
      direction: 'up',
      tone: 'good',
      text: '52h a mais que outubro',
    });
  });

  it('says so when there is nothing to compare with', () => {
    expect(compare([shift('2026-12-05', 60)])).toEqual({
      pill: null,
      note: 'Sem novembro para comparar',
    });
  });

  it('says so when both are equal so far', () => {
    const records = [shift('2026-11-05', 60), shift('2026-12-05', 60)];

    expect(compare(records)).toEqual({ pill: null, note: 'Igual a novembro até aqui' });
  });

  it('keeps the window in the text before the first shifts of both months', () => {
    expect(compare([shift('2026-11-20', 60)], DECEMBER, '2026-12-02')).toEqual({
      pill: null,
      note: 'Igual a novembro até aqui',
    });
  });

  it('says so when two past months are equal', () => {
    const records = [shift('2026-10-05', 60), shift('2026-11-30', 60)];

    expect(compare(records, NOVEMBER)).toEqual({ pill: null, note: 'Igual a outubro' });
  });

  it('has no pill in a future month', () => {
    const records = [shift('2026-12-05', 60), shift('2027-01-05', 60)];

    expect(compare(records, { month: 1, year: 2027 })).toEqual({ pill: null, note: null });
  });
});

describe('companies', () => {
  it('marks no company as removed without the list', () => {
    expect(isRemovedCompany(STUDIO.id, null)).toBe(false);
  });

  it('marks a company that is inactive or gone from the list', () => {
    expect(isRemovedCompany(STUDIO.id, [company(STUDIO.id)])).toBe(false);
    expect(isRemovedCompany(STUDIO.id, [company(STUDIO.id, false)])).toBe(true);
    expect(isRemovedCompany(STUDIO.id, [])).toBe(true);
  });

  it('sorts companies with equal minutes by name', () => {
    const records = [
      shift('2026-12-01', 60),
      shift('2026-12-02', 60, { companyId: ATELIER.id, company: ATELIER }),
    ];

    expect(companySlices(records, null).map((slice) => slice.name)).toEqual([
      ATELIER.name,
      STUDIO.name,
    ]);
  });

  it('sorts company slices by minutes', () => {
    const records = [
      shift('2026-12-01', 60),
      shift('2026-12-02', 90, { companyId: ATELIER.id, company: ATELIER }),
      shift('2026-12-03', 120, { companyId: ATELIER.id, company: ATELIER }),
    ];

    expect(companySlices(records, [company(ATELIER.id)])).toEqual([
      {
        companyId: ATELIER.id,
        name: ATELIER.name,
        isRemoved: false,
        minutes: 210,
        amount: 10500,
      },
      { companyId: STUDIO.id, name: STUDIO.name, isRemoved: true, minutes: 60, amount: 3000 },
    ]);
  });
});

describe('calendar and day', () => {
  const build = (records: OvertimeRecord[], viewed = DECEMBER) =>
    buildShiftMonth({ viewed, records, today: TODAY });

  it('starts the week on monday', () => {
    const month = build([]);

    expect(month.leadingBlanks).toBe(1);
    expect(month.days).toHaveLength(31);
    expect(build([], { month: 11, year: 2026 }).leadingBlanks).toBe(6);
  });

  it('levels days by minutes', () => {
    const { days } = build([
      shift('2026-12-01', 150),
      shift('2026-12-02', 151),
      shift('2026-12-03', 300),
      shift('2026-12-04', 301),
      shift('2026-11-05', 600),
    ]);

    expect(days.slice(0, 5).map((day) => day.level)).toEqual([1, 2, 2, 3, 0]);
  });

  it('adds the shifts of a day and marks today and the future', () => {
    const { days } = build([shift('2026-12-29', 255), shift('2026-12-29', 135)]);

    expect(days[28]).toEqual({
      day: '2026-12-29',
      dayNumber: 29,
      minutes: 390,
      count: 2,
      level: 3,
      isToday: true,
      isFuture: false,
    });
    expect(days[29]).toMatchObject({ isToday: false, isFuture: true });
  });

  it('picks the last day with shifts', () => {
    const records = [shift('2026-12-04', 60), shift('2026-12-18', 60), shift('2026-11-30', 60)];

    expect(defaultDay({ viewed: DECEMBER, records, today: TODAY })).toBe('2026-12-18');
  });

  it('falls back to today or to the first day without shifts', () => {
    expect(defaultDay({ viewed: DECEMBER, records: [], today: TODAY })).toBe(TODAY);
    expect(defaultDay({ viewed: NOVEMBER, records: [], today: TODAY })).toBe('2026-11-01');
  });

  it('finds the page of a day', () => {
    const records = Array.from({ length: 15 }, (_, index) =>
      shift(`2026-12-${String(20 - index).padStart(2, '0')}`, 60)
    );

    expect(pageOfDay({ records, day: '2026-12-10', limit: 10 })).toBe(2);
    expect(pageOfDay({ records, day: '2026-12-11', limit: 10 })).toBe(1);
    expect(pageOfDay({ records, day: '2026-12-25', limit: 10 })).toBe(1);
  });
});
