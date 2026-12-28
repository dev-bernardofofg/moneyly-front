import type { RowTone } from '@/types/routes-check-in.type';

export const TIMELINE_DAYS = 45;

export const TICK_DAYS = ['01', '15'];
// Marca mais perto que isso de hoje encavala no rótulo "hoje".
export const TICK_MIN_DAYS_FROM_TODAY = 4;
export const TICK_PATTERN = 'd MMM';

export const GAP_DAY_PATTERN = 'dd/MM';
// A corrente tolera só o dia de ontem.
export const CHECKING_MIN_GAP_DAYS = 2;

// Altura da coluna em % da linha.
export const COLUMN_MIN_HEIGHT = 14;
export const COLUMN_GROWTH = 74;

// Nome, barra e situação: o eixo e as linhas usam as mesmas colunas.
export const TIMELINE_GRID_CLASS = 'md:grid-cols-[10.5rem_minmax(0,1fr)_13.5rem] md:gap-x-3.5';
// Em barra estreita, marca depois disso encosta no rótulo "hoje".
export const TICK_NARROW_MAX_LEFT = 85;

// O âmbar não passa em AA sobre fundo claro: ali o texto fica na cor normal.
export const ROW_TONE_CLASS: Record<RowTone, string> = {
  muted: 'text-muted-foreground',
  plain: 'font-semibold text-foreground',
  warning: 'font-semibold text-foreground dark:text-warn',
  success: 'font-semibold text-income-strong',
  error: 'font-semibold text-expense-strong',
};

export const NOTICE_TONE_CLASS: Record<RowTone, string> = {
  muted: 'text-muted-foreground',
  plain: 'text-foreground',
  warning: 'text-foreground dark:text-warn',
  success: 'text-income-strong',
  error: 'text-expense-strong',
};
