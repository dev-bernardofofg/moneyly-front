export const RECURRING_SUMMARY_LIMIT = 100;
export const MONTHS_PER_YEAR = 12;

// Na ordem do dayOfWeek da API (0 = domingo).
export const EVERY_WEEKDAY = [
  'Todo domingo',
  'Toda segunda',
  'Toda terça',
  'Toda quarta',
  'Toda quinta',
  'Toda sexta',
  'Todo sábado',
] as const;
export const EVERY_DAY = 'Todo dia';
export const YEARLY_MONTH_PATTERN = 'MMMM';

export const NEXT_DAY_PATTERN = 'dd/MM';
export const NEXT_WORDS = {
  paused: 'pausada',
  today: 'hoje',
  tomorrow: 'amanhã',
  paidOn: 'paga em',
} as const;
