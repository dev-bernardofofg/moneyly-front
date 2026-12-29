import { ptBR } from 'date-fns/locale';
import type { Company } from '@/api/generated/types/Company';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IDeltaPill } from '@/types/components-cards.type';
import type {
  IAverage,
  ICompanySlice,
  IComparison,
  IGaugeSummary,
  IGaugeSummaryInput,
  IMonthData,
  IMonthViewInput,
  IMonthYear,
  IPageOfDayInput,
  IShiftDay,
  IShiftMonth,
} from '@/types/routes-overtime.type';
import { shiftMonth } from './overtime-month-navigator.helpers';
import {
  AVERAGE_ROUNDING_MINUTES,
  BEST_MONTH_CAPTION,
  CAPTION_PERCENT_RANGE,
  HEAT_LIMIT_MINUTES,
  HISTORY_MONTHS,
  ISO_WEEKDAY_PATTERN,
  MINUTES_PER_HOUR,
  MONTH_NAME_PATTERN,
  MONTH_SHORT_PATTERN,
} from './overtime.constant';

export const monthKey = ({ month, year }: IMonthYear): string =>
  `${year}-${String(month).padStart(2, '0')}`;

export const monthOfDay = (day: string): IMonthYear => {
  const [year, month] = day.split('-').map(Number);
  return { month, year };
};

const firstDay = (monthYear: IMonthYear): string => `${monthKey(monthYear)}-01`;

const dayOfMonth = (day: string): number => Number(day.slice(8));

const formatMonth = (monthYear: IMonthYear, pattern: string): string => {
  const start = FN_UTILS_DATE.startOfBusinessDayISO(firstDay(monthYear));
  return FN_UTILS_DATE.formatInBusinessTZ(start, pattern, ptBR);
};

export const recordDay = (record: OvertimeRecord): string =>
  FN_UTILS_DATE.businessDay(record.startTime);

export const recordsOfMonth = (
  records: OvertimeRecord[],
  { month, year }: IMonthYear
): OvertimeRecord[] => records.filter((record) => record.month === month && record.year === year);

const recordMinutes = (record: OvertimeRecord): number =>
  Math.round(Number(record.hoursWorked) * MINUTES_PER_HOUR);

export const totalMinutes = (records: OvertimeRecord[]): number =>
  records.reduce((total, record) => total + recordMinutes(record), 0);

export const totalAmount = (records: OvertimeRecord[]): number =>
  records.reduce((total, record) => total + record.amount, 0);

export const formatHoursShort = (minutes: number): string => {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (rest === 0) return `${hours}h`;
  return `${hours}h${String(rest).padStart(2, '0')}`;
};

export const historyWindow = (viewed: IMonthYear, current: IMonthYear): IMonthYear[] => {
  const viewedKey = monthKey(viewed);
  const oldestKey = monthKey(shiftMonth(current, 1 - HISTORY_MONTHS));
  let end = current;
  if (viewedKey < oldestKey || viewedKey > monthKey(current)) end = viewed;
  return Array.from({ length: HISTORY_MONTHS }, (_, index) =>
    shiftMonth(end, index + 1 - HISTORY_MONTHS)
  );
};

export const buildHistory = (records: OvertimeRecord[], months: IMonthYear[]): IMonthData[] =>
  months.map((monthYear) => ({ monthYear, records: recordsOfMonth(records, monthYear) }));

export const isRemovedCompany = (companyId: string, companies: Company[] | null): boolean => {
  if (!companies) return false;
  return !companies.some((company) => company.id === companyId && company.isActive);
};

export const companySlices = (
  records: OvertimeRecord[],
  companies: Company[] | null
): ICompanySlice[] => {
  const slices = new Map<string, ICompanySlice>();
  for (const record of records) {
    let slice = slices.get(record.companyId);
    if (!slice) {
      slice = {
        companyId: record.companyId,
        name: record.company.name,
        isRemoved: isRemovedCompany(record.companyId, companies),
        minutes: 0,
        amount: 0,
      };
      slices.set(record.companyId, slice);
    }
    slice.minutes += recordMinutes(record);
    slice.amount += record.amount;
  }
  return [...slices.values()].sort(
    (a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'pt-BR')
  );
};

const minutesByMonth = (records: OvertimeRecord[]): Map<string, number> => {
  const months = new Map<string, number>();
  for (const record of records) {
    const key = monthKey(record);
    let minutes = months.get(key);
    if (minutes === undefined) minutes = 0;
    months.set(key, minutes + recordMinutes(record));
  }
  return months;
};

export const describeGaugeSummary = ({ records, viewed }: IGaugeSummaryInput): IGaugeSummary => {
  const minutes = totalMinutes(recordsOfMonth(records, viewed));
  if (minutes === 0) return { fill: 0, caption: null };

  const months = minutesByMonth(records);
  // Empate no recorde: fica o mês mais recente.
  const [bestKey, best] = [...months].sort(
    ([keyA, a], [keyB, b]) => b - a || keyB.localeCompare(keyA)
  )[0];
  const fill = minutes / best;
  if (months.size < 2) return { fill, caption: null };
  if (minutes === best) return { fill, caption: BEST_MONTH_CAPTION };

  const bestMonth = monthOfDay(bestKey);
  let label = formatMonth(bestMonth, MONTH_SHORT_PATTERN);
  if (bestMonth.year !== viewed.year) label = `${label} de ${bestMonth.year}`;
  const { min, max } = CAPTION_PERCENT_RANGE;
  const percent = Math.min(max, Math.max(min, Math.round(fill * 100)));
  return {
    fill,
    caption: `${percent}% do seu maior mês (${label}, ${formatHoursShort(best)})`,
  };
};

export const describeComparison = ({ records, viewed, today }: IMonthViewInput): IComparison => {
  const viewedKey = monthKey(viewed);
  const currentKey = monthKey(monthOfDay(today));
  if (viewedKey > currentKey) return { pill: null, note: null };

  const previous = shiftMonth(viewed, -1);
  const previousName = formatMonth(previous, MONTH_NAME_PATTERN);
  const previousRecords = recordsOfMonth(records, previous);
  if (previousRecords.length === 0) {
    return { pill: null, note: `Sem ${previousName} para comparar` };
  }

  const isCurrent = viewedKey === currentKey;
  const minutesSoFar = (list: OvertimeRecord[]): number => {
    if (!isCurrent) return totalMinutes(list);
    const limit = dayOfMonth(today);
    return totalMinutes(list.filter((record) => dayOfMonth(recordDay(record)) <= limit));
  };
  const difference = minutesSoFar(recordsOfMonth(records, viewed)) - minutesSoFar(previousRecords);
  if (difference === 0) return { pill: null, note: `Igual a ${previousName}` };

  let direction: IDeltaPill['direction'] = 'down';
  let tone: IDeltaPill['tone'] = 'bad';
  let words = 'a menos';
  if (difference > 0) {
    direction = 'up';
    tone = 'good';
    words = 'a mais';
  }
  let text = `${formatHoursShort(Math.abs(difference))} ${words} que ${previousName}`;
  if (isCurrent) text = `${text} até aqui`;
  return { pill: { direction, tone, text }, note: null };
};

export const averageOf = (history: IMonthData[], viewed: IMonthYear): IAverage | null => {
  const viewedKey = monthKey(viewed);
  const others = history.filter(
    ({ monthYear, records }) => records.length > 0 && monthKey(monthYear) !== viewedKey
  );
  if (others.length < 2) return null;
  const total = others.reduce((sum, { records }) => sum + totalMinutes(records), 0);
  const steps = Math.round(total / others.length / AVERAGE_ROUNDING_MINUTES);
  return { minutes: steps * AVERAGE_ROUNDING_MINUTES, months: others.length };
};

const heatLevel = (minutes: number): IShiftDay['level'] => {
  const [low, high] = HEAT_LIMIT_MINUTES;
  if (minutes === 0) return 0;
  if (minutes <= low) return 1;
  if (minutes <= high) return 2;
  return 3;
};

export const buildShiftMonth = ({ viewed, records, today }: IMonthViewInput): IShiftMonth => {
  const first = firstDay(viewed);
  const last = FN_UTILS_DATE.addDays(firstDay(shiftMonth(viewed, 1)), -1);
  const monthRecords = recordsOfMonth(records, viewed);
  const days = Array.from({ length: dayOfMonth(last) }, (_, index): IShiftDay => {
    const day = FN_UTILS_DATE.addDays(first, index);
    const shifts = monthRecords.filter((record) => recordDay(record) === day);
    const minutes = totalMinutes(shifts);
    return {
      day,
      dayNumber: index + 1,
      minutes,
      count: shifts.length,
      level: heatLevel(minutes),
      isToday: day === today,
      isFuture: day > today,
    };
  });
  const isoWeekday = Number(FN_UTILS_DATE.formatDay(first, ISO_WEEKDAY_PATTERN));
  return { leadingBlanks: isoWeekday - 1, days };
};

export const defaultDay = ({ viewed, records, today }: IMonthViewInput): string => {
  const days = recordsOfMonth(records, viewed).map(recordDay).sort();
  const lastShiftDay = days.at(-1);
  if (lastShiftDay) return lastShiftDay;
  if (monthKey(viewed) === monthKey(monthOfDay(today))) return today;
  return firstDay(viewed);
};

export const pageOfDay = ({ records, day, limit }: IPageOfDayInput): number => {
  const index = records.findIndex((record) => recordDay(record) === day);
  if (index < 0) return 1;
  return Math.floor(index / limit) + 1;
};
