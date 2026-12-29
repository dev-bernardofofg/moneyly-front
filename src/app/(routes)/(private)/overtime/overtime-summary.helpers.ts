import { ptBR } from 'date-fns/locale';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IDeltaPill } from '@/types/components-cards.type';
import type {
  IAverage,
  IComparison,
  IGaugeSummary,
  IGaugeSummaryInput,
  IMonthData,
  IMonthViewInput,
  IMonthYear,
} from '@/types/routes-overtime.type';
import { monthOfDay, shiftMonth } from './overtime-month-navigator.helpers';
import {
  AVERAGE_ROUNDING_MINUTES,
  BEST_MONTH_CAPTION,
  CAPTION_PERCENT_RANGE,
  MONTH_NAME_PATTERN,
  MONTH_SHORT_PATTERN,
} from './overtime.constant';
import {
  dayOfMonth,
  firstDay,
  formatHoursShort,
  monthKey,
  recordDay,
  recordMinutes,
  recordsOfMonth,
  totalMinutes,
} from './overtime.helpers';

const formatMonth = (monthYear: IMonthYear, pattern: string): string => {
  const start = FN_UTILS_DATE.startOfBusinessDayISO(firstDay(monthYear));
  return FN_UTILS_DATE.formatInBusinessTZ(start, pattern, ptBR);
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
  if (difference === 0) {
    let note = `Igual a ${previousName}`;
    if (isCurrent) note = `${note} até aqui`;
    return { pill: null, note };
  }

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
