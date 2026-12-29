import type { IChartBar, IChartFrame, IChartFrameInput } from '@/types/routes-overtime.type';
import { monthOfDay } from './overtime-month-navigator.helpers';
import {
  BAR_MIN_SCALE_MINUTES,
  CHART_BAR,
  CHART_LABEL_EVERY,
  CHART_LABEL_SLOTS,
  CHART_PADDING,
} from './overtime.constant';
import { dayOfMonth, monthKey, recordDay, recordMinutes } from './overtime.helpers';
import { chartScale, cumulativeByDay, monthLength } from './rhythm-chart.helpers';

const labelEvery = (slot: number): number => {
  if (slot < CHART_LABEL_SLOTS.narrow) return CHART_LABEL_EVERY.narrow;
  if (slot < CHART_LABEL_SLOTS.medium) return CHART_LABEL_EVERY.medium;
  return CHART_LABEL_EVERY.wide;
};

export const chartFrame = ({ data, size }: IChartFrameInput): IChartFrame => {
  const { viewed, records, today } = data;
  const days = monthLength(viewed);
  let lastDay = days;
  if (monthKey(viewed) === monthKey(monthOfDay(today))) lastDay = dayOfMonth(today);

  const current = cumulativeByDay(records);
  // O último ponto leva o total: o outro mês pode ser mais longo que o visto.
  const endOnTotal = (values: number[]) => {
    const series = [...values];
    series[days - 1] = values[values.length - 1];
    return series;
  };
  let previous: number[] | null = null;
  if (data.previous.length > 0) previous = endOnTotal(cumulativeByDay(data.previous));
  let average: number[] | null = null;
  if (data.average) average = endOnTotal(data.average);

  let biggest = current[days - 1];
  if (previous) biggest = Math.max(biggest, previous[days - 1]);
  if (average) biggest = Math.max(biggest, average[days - 1]);
  const { top, step } = chartScale(biggest);

  const barsHeight = Math.round(size.height * CHART_BAR.share);
  const barBottom = size.height - CHART_PADDING.bottom;
  const lineBottom = barBottom - barsHeight - CHART_PADDING.between;
  const slot = (size.width - CHART_PADDING.left - CHART_PADDING.right) / days;
  const x = (day: number) => CHART_PADDING.left + slot * (day - 0.5);
  const y = (minutes: number) => lineBottom - (minutes / top) * (lineBottom - CHART_PADDING.top);

  const ordered = [...records].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const dayTotals = new Map<string, number>();
  for (const record of ordered) {
    const date = recordDay(record);
    let minutes = dayTotals.get(date);
    if (minutes === undefined) minutes = 0;
    dayTotals.set(date, minutes + recordMinutes(record));
  }
  const barScale = Math.max(BAR_MIN_SCALE_MINUTES, ...dayTotals.values());
  const width = Math.max(
    CHART_BAR.minWidth,
    Math.min(CHART_BAR.maxWidth, slot - CHART_BAR.gap - 1)
  );
  const stacked = new Map<string, number>();
  const bars = ordered.map((record): IChartBar => {
    const date = recordDay(record);
    const height = Math.max(CHART_BAR.minHeight, (recordMinutes(record) / barScale) * barsHeight);
    let base = stacked.get(date);
    let gap: number = CHART_BAR.gap;
    if (base === undefined) {
      base = barBottom;
      gap = 0;
    }
    stacked.set(date, base - height);
    return {
      id: record.id,
      day: date,
      x: x(dayOfMonth(date)) - width / 2,
      y: base - height,
      width,
      height: height - gap,
    };
  });

  const every = labelEvery(slot);
  return {
    days,
    slot,
    lastDay,
    current,
    previous,
    average,
    ticks: Array.from({ length: top / step + 1 }, (_, index) => index * step),
    labelDays: Array.from({ length: Math.ceil(days / every) }, (_, index) => 1 + index * every),
    bars,
    lineBottom,
    barBottom,
    x,
    y,
  };
};
