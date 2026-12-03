import { overtimeRange } from '@/schemas/overtime.schema';

export const calcHours = (date: string, start: string, end: string): number | null => {
  if (!date || !start || !end || start === end) return null;
  const { startLocal, endLocal } = overtimeRange(date, start, end);
  return (new Date(endLocal).getTime() - new Date(startLocal).getTime()) / 3600000;
};
