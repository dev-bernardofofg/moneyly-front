export const HISTORY_MONTHS = 8;
export const MINUTES_PER_HOUR = 60;
export const AVERAGE_ROUNDING_MINUTES = 15;
// Teto, em minutos, dos degraus 1 e 2 do calendário; acima do último é o degrau 3.
export const HEAT_LIMIT_MINUTES = [150, 300] as const;
// Unificar com o WEEKDAY_LABELS do calendário do Início quando o branch de recorrentes entrar.
export const OVERTIME_WEEKDAY_LABELS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'] as const;
export const REMOVED_SUFFIX = '(removida)';

export const MONTH_NAME_PATTERN = 'MMMM';
export const MONTH_SHORT_PATTERN = 'MMM';
export const ISO_WEEKDAY_PATTERN = 'i';
export const MONTH_TITLE_PATTERN = "MMMM 'de' yyyy";
export const DAY_NAME_PATTERN = "d 'de' MMMM";
export const DAY_TITLE_PATTERN = "d 'de' MMM";
export const SHORT_DATE_PATTERN = 'dd/MM';
export const TIME_PATTERN = 'HH:mm';
// Altura da coluna, em % do espaço: a maior deixa lugar para o valor e a menor continua visível.
export const COLUMN_HEIGHT_PERCENT = { min: 4, max: 82 } as const;
export const NO_SHIFT_MARK = '–';
export const BEST_MONTH_CAPTION = 'Seu maior mês até agora';
// Abaixo do recorde o arredondamento não pode anunciar 0% nem 100%.
export const CAPTION_PERCENT_RANGE = { min: 1, max: 99 } as const;

export const OVERTIME_PAGE_LIMIT = 100;
// Sufixo da chave: o prefixo continua sendo o das horas extras, então a invalidação alcança.
export const OVERTIME_HISTORY_KEY = 'all';
export const CSV_MIME_TYPE = 'text/csv;charset=utf-8;';
export const CSV_BOM = '\uFEFF';
