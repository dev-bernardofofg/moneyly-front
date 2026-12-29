import { addDays, addMonths, format, getISODay, Locale, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatInTimeZone, fromZonedTime, toZonedTime } from 'date-fns-tz';

export const BUSINESS_TZ = 'America/Sao_Paulo';
const DAY_PATTERN = 'yyyy-MM-dd';

const businessDay = (value: string): string => formatInTimeZone(value, BUSINESS_TZ, DAY_PATTERN);

// Aritmética sobre yyyy-MM-dd: parseISO lê o dia no fuso local e o format devolve no mesmo fuso.
const shiftDays = (day: string, amount: number): string =>
  format(addDays(parseISO(day), amount), DAY_PATTERN);

export const FN_UTILS_DATE = {
  today: (): string => formatInTimeZone(new Date(), BUSINESS_TZ, DAY_PATTERN),

  businessDay,

  addDays: shiftDays,

  mondayOf: (day: string): string => shiftDays(day, 1 - getISODay(parseISO(day))),

  addMonths: (day: string, amount: number): string =>
    format(addMonths(parseISO(day), amount), DAY_PATTERN),

  // Os campos *End da API são exclusivos: o último dia do período é o anterior.
  lastDayOf: (exclusiveEnd: string): string => shiftDays(businessDay(exclusiveEnd), -1),

  formatDay: (day: string, pattern: string): string => format(parseISO(day), pattern),

  // Com nome de mês ou de dia da semana, em português.
  formatDayWords: (day: string, pattern: string): string =>
    format(parseISO(day), pattern, { locale: ptBR }),

  formatLastDay: (exclusiveEnd: string, pattern: string): string =>
    format(parseISO(shiftDays(businessDay(exclusiveEnd), -1)), pattern),

  startOfBusinessDayISO: (day: string): string =>
    fromZonedTime(`${day}T00:00:00`, BUSINESS_TZ).toISOString(),

  endOfBusinessDayISO: (value: string): string => {
    const dayOnly = value.includes('T') ? value.split('T')[0] : value;
    return fromZonedTime(`${dayOnly}T23:59:59.999`, BUSINESS_TZ).toISOString();
  },

  formatInBusinessTZ: (
    value: string | number | Date,
    pattern = 'dd/MM/yyyy',
    locale?: Locale
  ): string => formatInTimeZone(new Date(value), BUSINESS_TZ, pattern, { locale }),

  toBusinessZoned: (value: string | number | Date): Date =>
    toZonedTime(new Date(value), BUSINESS_TZ),

  toBusinessDatetimeLocal: (iso: string): string =>
    formatInTimeZone(new Date(iso), BUSINESS_TZ, "yyyy-MM-dd'T'HH:mm"),

  fromBusinessDatetimeLocal: (datetimeLocal: string): string =>
    fromZonedTime(`${datetimeLocal}:00`, BUSINESS_TZ).toISOString(),
};

export { format };
