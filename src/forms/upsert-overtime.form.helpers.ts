import type { OvertimeRecord } from '@/api/generated';
import { FN_UTILS_DATE } from '@/lib/date';
import { overtimeRange } from '@/schemas/overtime.schema';
import type { UpsertOvertimeFormValues } from '@/types/schemas.type';
import { differenceInMinutes, parseISO } from 'date-fns';
import { minutesInHour } from 'date-fns/constants';

export const calcHours = (date: string, start: string, end: string): number | null => {
  if (!date || !start || !end || start === end) return null;
  const { startLocal, endLocal } = overtimeRange(date, start, end);
  // Lido como UTC: no fuso do aparelho, uma virada de horário de verão mudaria a duração.
  return differenceInMinutes(parseISO(`${endLocal}Z`), parseISO(`${startLocal}Z`)) / minutesInHour;
};

export const toOvertimeFormValues = (record: OvertimeRecord): UpsertOvertimeFormValues => {
  let description = '';
  if (record.description != null) description = record.description;
  const [date, start] = FN_UTILS_DATE.toBusinessDatetimeLocal(record.startTime).split('T');
  const [, end] = FN_UTILS_DATE.toBusinessDatetimeLocal(record.endTime).split('T');
  return { companyId: record.companyId, description, date, start, end };
};
