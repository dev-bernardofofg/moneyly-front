import { addMonths, format, parseISO, setYear, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PICKED_DAY_PATTERN } from './base-date-picker.constant';

export const pickedDayLabel = (value: string): string =>
  format(parseISO(value), PICKED_DAY_PATTERN, { locale: ptBR });

// O <label for> vence o texto do botão: sem o nome completo, o leitor de tela não diz a data.
export const datePickerName = (value: string, title?: string): string | undefined => {
  if (!title || !value) return undefined;
  return `${title}: ${pickedDayLabel(value)}`;
};

// Parte do primeiro dia: setMonth no dia 31 estoura para o mês seguinte e a navegação trava ou pula.
export const shiftMonth = (date: Date, delta: number): Date => addMonths(startOfMonth(date), delta);

export const withYear = (date: Date, year: number): Date => setYear(startOfMonth(date), year);

export const visibleYears = (fromYear: number, toYear: number, displayedYear: number): number[] => {
  const lastYear = Math.max(toYear, displayedYear);
  return Array.from({ length: lastYear - fromYear + 1 }, (_, i) => lastYear - i);
};
