import type { OvertimeRecord } from '@/api/generated';
import { FN_UTILS_DATE } from '@/lib/date';
import { overtimeRange } from '@/schemas/overtime.schema';
import type { UpsertOvertimeFormValues } from '@/types/schemas.type';

export const calcHours = (date: string, start: string, end: string): number | null => {
  if (!date || !start || !end || start === end) return null;
  const { startLocal, endLocal } = overtimeRange(date, start, end);
  return (new Date(endLocal).getTime() - new Date(startLocal).getTime()) / 3600000;
};

export const toOvertimeFormValues = (record: OvertimeRecord): UpsertOvertimeFormValues => {
  let description = '';
  if (record.description != null) description = record.description;
  const [date, start] = FN_UTILS_DATE.toBusinessDatetimeLocal(record.startTime).split('T');
  const [, end] = FN_UTILS_DATE.toBusinessDatetimeLocal(record.endTime).split('T');
  return { companyId: record.companyId, description, date, start, end };
};
