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
export const MONTHLY_WORDS = { every: 'Todo dia' } as const;
export const YEARLY_WORDS = { every: 'Todo', of: 'de' } as const;
export const YEARLY_MONTH_PATTERN = 'MMMM';

export const NEXT_DAY_PATTERN = 'dd/MM';
export const NEXT_WORDS = {
  paused: 'pausada',
  today: 'hoje',
  tomorrow: 'amanhã',
  paidOn: 'paga em',
  in: 'em',
  days: 'dias',
} as const;

export const GAUGE_WORDS = {
  title: 'Fixo por mês',
  committed: 'da renda fixa comprometida',
  income: 'Entra',
  left: 'Sobra',
  missing: 'Falta',
  noIncome: 'Cadastre o salário',
} as const;

export const PERIOD_DAY_PATTERN = 'd MMM';
export const CELL_DAY_NAME_PATTERN = "d 'de' MMMM";
export const CELL_DAY_PATTERN = 'd';
export const MAX_CELL_ICONS = 3;
export const PAID_MARK = '✓';
export const CALENDAR_WORDS = { paid: 'paga', remaining: 'Ainda sai até', to: 'a' } as const;
