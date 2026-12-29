import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IRhythmData } from '@/types/routes-overtime.type';
import { describe, expect, it } from 'vitest';
import { cumulativeByDay } from './rhythm-chart.helpers';
import { chartFrame } from './rhythm-frame.helpers';

const shift = (day: string, minutes: number, id = day): OvertimeRecord => {
  const [year, month] = day.split('-').map(Number);
  return {
    id,
    userId: 'user',
    companyId: 'studio',
    description: null,
    startTime: `${day}T15:00:00Z`,
    endTime: `${day}T16:00:00Z`,
    hoursWorked: (minutes / 60).toFixed(2),
    hourlyRateSnapshot: 3000,
    amount: minutes * 50,
    month,
    year,
    transactionId: null,
    createdAt: `${day}T15:00:00Z`,
    updatedAt: `${day}T15:00:00Z`,
    company: { id: 'studio', name: 'Estúdio Farol' },
  };
};

const frameOf = (changes: Partial<IRhythmData> = {}) =>
  chartFrame({
    data: {
      viewed: { month: 12, year: 2026 },
      records: [shift('2026-12-01', 120)],
      previous: [],
      average: null,
      averageMonths: 0,
      today: '2026-12-29',
      ...changes,
    },
    size: { width: 900, height: 300 },
  });

// 50h num dia só: pede 3 linhas de 20h.
const fiftyHours = (day: string) => [shift(day, 3000)];
const topTick = (changes: Partial<IRhythmData>) => frameOf(changes).ticks.at(-1);

describe('chartFrame', () => {
  it('scales the lines by the largest of the three series', () => {
    expect(topTick({})).toBe(600);
    expect(topTick({ records: fiftyHours('2026-12-01') })).toBe(3600);
    expect(topTick({ previous: fiftyHours('2026-11-03') })).toBe(3600);
    expect(topTick({ average: cumulativeByDay(fiftyHours('2026-11-03')) })).toBe(3600);
  });

  it('does not let a short day fill the bar area', () => {
    const [bar] = frameOf({ records: [shift('2026-12-01', 60)] }).bars;

    // 1h de 8h, numa faixa de 81px (27% de 300).
    expect(bar.height).toBeCloseTo(81 / 8);
  });

  it('scales the bars by the biggest day above eight hours', () => {
    const [bar] = frameOf({ records: [shift('2026-12-01', 600)] }).bars;

    expect(bar.height).toBeCloseTo(81);
  });

  it('stacks the shifts of one day with a gap', () => {
    const { bars, barBottom } = frameOf({
      records: [shift('2026-12-01', 120, 'a'), shift('2026-12-01', 240, 'b')],
    });
    const [first, second] = bars;

    expect(first.y + first.height).toBeCloseTo(barBottom);
    expect(second.x).toBe(first.x);
    expect(second.y + second.height).toBeCloseTo(first.y - 2);
  });

  it.each([
    ['past', { month: 2, year: 2026 }, 28],
    ['leap', { month: 2, year: 2028 }, 29],
    ['30 day', { month: 11, year: 2026 }, 30],
    ['future', { month: 1, year: 2027 }, 31],
  ])('runs the line to the last day of a %s month', (_name, viewed, days) => {
    const frame = frameOf({ viewed, records: [] });

    expect(frame.days).toBe(days);
    expect(frame.lastDay).toBe(days);
  });

  it('ends the other lines on the whole total of a longer month', () => {
    // Janeiro tem 31 dias e fevereiro, 28: o plantão do dia 30 não pode sumir.
    const previous = fiftyHours('2027-01-30');
    const frame = frameOf({
      viewed: { month: 2, year: 2027 },
      records: [],
      previous,
      average: cumulativeByDay(previous),
    });

    expect(frame.previous?.[27]).toBe(3000);
    expect(frame.previous?.[26]).toBe(0);
    expect(frame.average?.[27]).toBe(3000);
    expect(frame.ticks.at(-1)).toBe(3600);
  });

  it('stops the line today on the current month', () => {
    expect(frameOf().lastDay).toBe(29);
  });
});
