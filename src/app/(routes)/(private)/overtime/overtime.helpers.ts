import { ptBR } from 'date-fns/locale';
import type { Company } from '@/api/generated/types/Company';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { FN_UTILS_DATE } from '@/lib/date';
import type {
  ICompanySlice,
  IMonthData,
  IMonthViewInput,
  IMonthYear,
  IPageOfDayInput,
  IShiftDay,
  IShiftMonth,
} from '@/types/routes-overtime.type';
import { monthOfDay, shiftMonth } from './overtime-month-navigator.helpers';
import {
  HEAT_LIMIT_MINUTES,
  HISTORY_MONTHS,
  ISO_WEEKDAY_PATTERN,
  MINUTES_PER_HOUR,
  REMOVED_SUFFIX,
} from './overtime.constant';

export const monthKey = ({ month, year }: IMonthYear): string =>
  `${year}-${String(month).padStart(2, '0')}`;

export const firstDay = (monthYear: IMonthYear): string => `${monthKey(monthYear)}-01`;

export const formatDayName = (day: string, pattern: string): string => {
  const start = FN_UTILS_DATE.startOfBusinessDayISO(day);
  return FN_UTILS_DATE.formatInBusinessTZ(start, pattern, ptBR);
};

export const formatMonth = (monthYear: IMonthYear, pattern: string): string =>
  formatDayName(firstDay(monthYear), pattern);

export const capitalizeFirst = (text: string): string =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export const dayOfMonth = (day: string): number => Number(day.slice(8));

export const recordDay = (record: OvertimeRecord): string =>
  FN_UTILS_DATE.businessDay(record.startTime);

export const recordsOfMonth = (
  records: OvertimeRecord[],
  { month, year }: IMonthYear
): OvertimeRecord[] => records.filter((record) => record.month === month && record.year === year);

export const recordMinutes = (record: OvertimeRecord): number =>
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

export const companyLabel = (name: string, isRemoved: boolean): string => {
  if (!isRemoved) return name;
  return `${name} ${REMOVED_SUFFIX}`;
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
