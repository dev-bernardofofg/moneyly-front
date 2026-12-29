import { FN_UTILS_DATE } from '@/lib/date';
import type { IMonthYear } from '@/types/routes-overtime.type';
import { MONTHS_IN_YEAR } from './overtime-month-navigator.constant';

export const shiftMonth = ({ month, year }: IMonthYear, delta: number): IMonthYear => {
  const monthIndex = year * MONTHS_IN_YEAR + (month - 1) + delta;
  return {
    month: (monthIndex % MONTHS_IN_YEAR) + 1,
    year: Math.floor(monthIndex / MONTHS_IN_YEAR),
  };
};

export const monthOfDay = (day: string): IMonthYear => {
  const [year, month] = day.split('-').map(Number);
  return { month, year };
};

export const currentMonthYear = (): IMonthYear => monthOfDay(FN_UTILS_DATE.today());
