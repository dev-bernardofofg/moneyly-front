export const CALENDAR_MAX_WEEKS = 8;
export const DAYS_PER_WEEK = 7;
export const SPENT_LEVELS = 3;
export const DAY_WORDS_PATTERN = "d 'de' MMMM";

export const CELL_WORDS = {
  today: 'hoje',
  payday: 'salário',
  spent: 'gastos',
  missing: 'sem extrato',
  income: 'entra',
  outgoing: 'sai',
  pending: 'com pendente',
  bill: 'fatura',
  paid: 'paga',
} as const;

export const CALENDAR_TITLE = 'Seu período';
export const CALENDAR_ERRORS = {
  period: 'Não foi possível carregar o período.',
  spending: 'Não foi possível carregar os gastos do período.',
} as const;
export const WEEKDAY_LABELS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'] as const;
export const DAY_NUMBER_PATTERN = 'd';
export const WEEKDAY_NAME_PATTERN = 'EEEE';

// Um por nível de gasto. O texto muda junto com o fundo para passar em AA nos dois temas.
export const CELL_LEVEL_STYLES = [
  'bg-foreground/5 text-muted-foreground',
  'bg-primary-strong/14 text-muted-foreground',
  'bg-primary-strong/34 text-foreground',
  'bg-primary-strong text-background',
] as const;
// Acima deste nível o fundo não deixa o verde e o vermelho passarem em AA.
export const MAX_COLORED_LEVEL = 1;

export const SALARY_LABELS = { plain: 'Salário', overtime: 'Salário + horas' } as const;
