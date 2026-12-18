import { FN_UTILS_DATE } from '@/lib/date';
import {
  PERIOD_CALENDAR_YEARS_AHEAD,
  PERIOD_CALENDAR_YEARS_BACK,
  SUGGESTED_PERIOD_MONTHS,
} from './period.form.constant';

export const suggestExpectedLastDay = (lastDay: string): string =>
  FN_UTILS_DATE.addMonths(lastDay, SUGGESTED_PERIOD_MONTHS);

export const calendarYears = (today: string) => {
  const year = Number(today.slice(0, 4));
  return {
    fromYear: year - PERIOD_CALENDAR_YEARS_BACK,
    toYear: year + PERIOD_CALENDAR_YEARS_AHEAD,
  };
};
