import { REMOVED_SUFFIX } from '@/app/(routes)/(private)/overtime/overtime.constant';
import type { OvertimeRecord } from '@/api/generated';
import { FN_UTILS_DATE } from '@/lib/date';
import { getUpsertOvertimeDefaultValues, overtimeRange } from '@/schemas/overtime.schema';
import type { Option } from '@/types/components-forms.type';
import type {
  ICompanyOptionsInput,
  IOvertimeInitialValuesInput,
  IPreviewRate,
  IPreviewRateInput,
} from '@/types/forms.type';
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

export const getOvertimeInitialValues = ({
  record,
  defaultDate,
}: IOvertimeInitialValuesInput): UpsertOvertimeFormValues => {
  if (record) return toOvertimeFormValues(record);
  const values = getUpsertOvertimeDefaultValues();
  if (defaultDate) values.date = defaultDate;
  return values;
};

// A taxa do registro fica congelada enquanto a empresa não muda, como no back.
export const previewRate = ({
  record,
  company,
  companyId,
}: IPreviewRateInput): IPreviewRate | null => {
  if (record && record.companyId === companyId) {
    return { rate: record.hourlyRateSnapshot, isFrozen: true };
  }
  if (!company) return null;
  return { rate: company.hourlyRate, isFrozen: false };
};

// Arredonda as horas antes, como o back, para a prévia bater com o valor salvo.
export const previewAmount = (hours: number, rate: number): number =>
  Math.round((Math.round(hours * 100) / 100) * rate);

export const companyOptions = ({ companies, record }: ICompanyOptionsInput): Option[] => {
  if (!companies) {
    if (!record) return [];
    return [{ label: record.name, value: record.id }];
  }
  const options: Option[] = companies
    .filter((company) => company.isActive)
    .map((company) => ({ label: company.name, value: company.id }));
  if (record && !options.some((option) => option.value === record.id)) {
    options.push({ label: `${record.name} ${REMOVED_SUFFIX}`, value: record.id });
  }
  return options;
};
