import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  IChartDayInput,
  IChartScale,
  ILinePathInput,
  IMonthYear,
  IRhythmData,
} from '@/types/routes-overtime.type';
import { shiftMonth } from './overtime-month-navigator.helpers';
import {
  CHART_MAX_STEPS,
  CHART_MIN_TOP_MINUTES,
  CHART_STEP_HOURS,
  MINUTES_PER_HOUR,
  MONTH_NAME_PATTERN,
  SHIFT_ROUNDING_MINUTES,
  SHORT_DATE_PATTERN,
  WEEKDAY_FULL_PATTERN,
} from './overtime.constant';
import {
  capitalizeFirst,
  dayOfMonth,
  firstDay,
  formatDayName,
  formatHoursShort,
  formatMonth,
  recordDay,
  recordMinutes,
  totalAmount,
  totalMinutes,
} from './overtime.helpers';

const LONGEST_MONTH = 31;

export const chartDay = (viewed: IMonthYear, day: number): string =>
  FN_UTILS_DATE.addDays(firstDay(viewed), day - 1);

export const monthLength = (month: IMonthYear): number =>
  dayOfMonth(FN_UTILS_DATE.addDays(firstDay(shiftMonth(month, 1)), -1));

export const cumulativeByDay = (records: OvertimeRecord[]): number[] => {
  const byDay = new Array<number>(LONGEST_MONTH).fill(0);
  for (const record of records) byDay[dayOfMonth(recordDay(record)) - 1] += recordMinutes(record);
  let total = 0;
  return byDay.map((minutes) => (total += minutes));
};

export const averageByDay = (series: number[][]): number[] | null => {
  if (series.length < 2) return null;
  return series[0].map(
    (_, index) => series.reduce((total, values) => total + values[index], 0) / series.length
  );
};

export const chartScale = (maxMinutes: number): IChartScale => {
  const hours = Math.max(maxMinutes, CHART_MIN_TOP_MINUTES) / MINUTES_PER_HOUR;
  let step: number | undefined = CHART_STEP_HOURS.find((size) => hours / size <= CHART_MAX_STEPS);
  if (!step) {
    const biggest = CHART_STEP_HOURS[CHART_STEP_HOURS.length - 1];
    step = Math.ceil(hours / CHART_MAX_STEPS / biggest) * biggest;
  }
  return {
    top: Math.ceil(hours / step) * step * MINUTES_PER_HOUR,
    step: step * MINUTES_PER_HOUR,
  };
};

export const linePath = ({ values, until, x, y }: ILinePathInput): string =>
  values
    .slice(0, until)
    .map((minutes, index) => {
      let command = 'L';
      if (index === 0) command = 'M';
      return `${command}${x(index + 1)} ${y(minutes)}`;
    })
    .join('');

export const describeChartDay = ({
  viewed,
  records,
  previous,
  today,
  day,
}: IChartDayInput): string => {
  const date = chartDay(viewed, day);
  // O "EEEE" do ptBR devolve "terça-feira".
  const weekday = capitalizeFirst(formatDayName(date, WEEKDAY_FULL_PATTERN).split('-')[0]);
  const lines = [`${weekday}, ${FN_UTILS_DATE.formatDay(date, SHORT_DATE_PATTERN)}`];

  const shifts = records.filter((record) => recordDay(record) === date);
  if (shifts.length === 0) lines.push('Sem plantão');
  else {
    const amount = FN_UTILS_NUMBERS.formatCurrency(totalAmount(shifts));
    lines.push(`${formatHoursShort(totalMinutes(shifts))} · ${amount}`);
  }

  if (date <= today) {
    lines.push(`Somado: ${formatHoursShort(cumulativeByDay(records)[day - 1])}`);
  }
  if (previous.length > 0) {
    const month = shiftMonth(viewed, -1);
    const name = capitalizeFirst(formatMonth(month, MONTH_NAME_PATTERN));
    const sameDay = Math.min(day, monthLength(month));
    const minutes = cumulativeByDay(previous)[sameDay - 1];
    lines.push(`${name} no dia ${sameDay}: ${formatHoursShort(minutes)}`);
  }
  return lines.join('\n');
};

export const describeShiftFacts = ({ records, previous, average }: IRhythmData): string => {
  if (records.length === 0) {
    const empty = 'Nenhum plantão neste mês.';
    if (previous.length === 0 && !average) return empty;
    return `${empty} As linhas mostram os meses anteriores.`;
  }

  let shifts = 'plantões';
  if (records.length === 1) shifts = 'plantão';
  const dayCount = new Set(records.map(recordDay)).size;
  let days = 'dias';
  if (dayCount === 1) days = 'dia';
  const steps = Math.round(totalMinutes(records) / records.length / SHIFT_ROUNDING_MINUTES);
  const perShift = formatHoursShort(steps * SHIFT_ROUNDING_MINUTES);
  return `${records.length} ${shifts} em ${dayCount} ${days} · ${perShift} por plantão. Somadas em cima, por dia embaixo`;
};
