import { format } from '@/lib/date';
import { addMonths, getDaysInMonth, parseISO, setDate, startOfMonth } from 'date-fns';

const PREVIEW_PATTERN = 'dd/MM';

const dayInMonth = (monthStart: Date, day: number) =>
  setDate(monthStart, Math.min(day, getDaysInMonth(monthStart)));

// today = 'yyyy-MM-dd' (FN_UTILS_DATE.today(), dia de São Paulo).
export const previewCurrentPeriod = (startDay: number, endDay: number, today: string) => {
  if (!Number.isInteger(startDay) || !Number.isInteger(endDay)) return null;

  const base = parseISO(today);
  let startMonth = startOfMonth(base);
  if (base.getDate() < startDay) startMonth = addMonths(startMonth, -1);

  let endMonth = startMonth;
  if (endDay < startDay) endMonth = addMonths(startMonth, 1);

  const start = dayInMonth(startMonth, startDay);
  const end = dayInMonth(endMonth, endDay);

  return `${format(start, PREVIEW_PATTERN)} a ${format(end, PREVIEW_PATTERN)}`;
};
