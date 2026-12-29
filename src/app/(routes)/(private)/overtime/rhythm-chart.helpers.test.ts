import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { describe, expect, it } from 'vitest';
import {
  averageByDay,
  chartScale,
  cumulativeByDay,
  describeChartDay,
  linePath,
} from './rhythm-chart.helpers';

const shift = (day: string, minutes: number, amount: number): OvertimeRecord => {
  const [year, month] = day.split('-').map(Number);
  return {
    id: `${day}-${minutes}`,
    userId: 'user',
    companyId: 'studio',
    description: null,
    startTime: `${day}T15:00:00Z`,
    endTime: `${day}T16:00:00Z`,
    hoursWorked: (minutes / 60).toFixed(2),
    hourlyRateSnapshot: 3000,
    amount,
    month,
    year,
    transactionId: null,
    createdAt: `${day}T15:00:00Z`,
    updatedAt: `${day}T15:00:00Z`,
    company: { id: 'studio', name: 'Estúdio Farol' },
  };
};

const data = {
  viewed: { month: 12, year: 2026 },
  records: [
    shift('2026-12-01', 120, 6000),
    shift('2026-12-29', 255, 12750),
    shift('2026-12-29', 135, 6750),
  ],
  previous: [shift('2026-11-03', 90, 4500)],
  average: null,
  averageMonths: 0,
  today: '2026-12-29',
};

describe('cumulativeByDay', () => {
  it('accumulates hours by day', () => {
    const series = cumulativeByDay(data.records);

    expect(series).toHaveLength(31);
    expect(series[0]).toBe(120);
    expect(series[27]).toBe(120);
    expect(series[28]).toBe(510);
    expect(series[30]).toBe(510);
  });
});

describe('averageByDay', () => {
  it('averages two or more series', () => {
    expect(
      averageByDay([
        [60, 120],
        [120, 300],
      ])
    ).toEqual([90, 210]);
  });

  it('has no average with one', () => {
    expect(averageByDay([[60, 120]])).toBeNull();
    expect(averageByDay([])).toBeNull();
  });
});

describe('chartScale', () => {
  it('picks a readable scale', () => {
    expect(chartScale(2970)).toEqual({ top: 3600, step: 1200 });
    expect(chartScale(0)).toEqual({ top: 600, step: 300 });
    // Acima do último passo da lista continuam no máximo 4 linhas.
    expect(chartScale(15000)).toEqual({ top: 18000, step: 6000 });
  });
});

describe('linePath', () => {
  it('stops the line on the given day', () => {
    const path = linePath({
      values: [10, 20, 30, 40],
      until: 3,
      x: (day) => day * 2,
      y: (minutes) => 100 - minutes,
    });

    expect(path).toBe('M2 90L4 80L6 70');
  });
});

describe('describeChartDay', () => {
  it('describes a day with and without shifts', () => {
    expect(describeChartDay({ ...data, day: 29 })).toBe(
      'Terça, 29/12\n6h30 · R$\u00a0195,00\nSomado: 8h30\nNovembro no dia 29: 1h30'
    );
    expect(describeChartDay({ ...data, previous: [], day: 5 })).toBe(
      'Sábado, 05/12\nSem plantão\nSomado: 2h'
    );
    // Novembro não tem dia 31.
    expect(describeChartDay({ ...data, day: 31 })).toContain('Novembro no dia 30: 1h30');
    // Dia futuro não tem soma.
    expect(describeChartDay({ ...data, previous: [], day: 30 })).toBe('Quarta, 30/12\nSem plantão');
  });
});
