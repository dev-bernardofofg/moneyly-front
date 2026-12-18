import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PICKED_DAY_PATTERN } from './base-date-picker.constant';

export const pickedDayLabel = (value: string): string =>
  format(parseISO(value), PICKED_DAY_PATTERN, { locale: ptBR });

// O <label for> vence o texto do botão: sem o nome completo, o leitor de tela não diz a data.
export const datePickerName = (value: string, title?: string): string | undefined => {
  if (!title || !value) return undefined;
  return `${title}: ${pickedDayLabel(value)}`;
};
