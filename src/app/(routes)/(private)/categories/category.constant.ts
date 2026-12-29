export const CATEGORY_TILE_KIND = {
  expense: 'expense',
  income: 'income',
  unused: 'unused',
  unknown: 'unknown',
} as const;

// Altura mínima de uma coluna do gráfico pequeno, em %.
export const MIN_BAR_PCT = 8;
export const ZERO_BAR_PCT = 4;

export const OWN_SUFFIX = 'sua';
export const UNAVAILABLE_VALUE_WORDS = 'valor indisponível';
export const NEVER_USED_WORDS = 'nunca usada';
export const STILL_WORDS = 'sem movimento';
export const STILL_AVERAGE_WORDS = 'média de';
export const EXPENSE_WORDS = 'gasto de';
export const INCOME_WORDS = 'entrou';
export const ON_AVERAGE_WORDS = 'na média';
export const AVERAGE_DIRECTION_WORDS = { up: 'acima da média', down: 'abaixo da média' } as const;
export const SEE_DETAIL_WORDS = 'Ver detalhe';

export const NO_VALUES_LABEL = 'Valores indisponíveis';
export const NOTHING_COMPARED_LABEL = 'sem período para comparar';
export const COMPARED_PREFIX = 'vs. média de';
export const OPEN_PERIOD_LABEL = 'parcial até hoje';
