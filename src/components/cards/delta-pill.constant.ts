// Abaixo disso a variação não vira pílula.
export const MIN_DELTA_PCT = 1;

export const DELTA_ARROWS = {
  up: { symbol: '▲', label: 'subiu' },
  down: { symbol: '▼', label: 'caiu' },
} as const;

export const DELTA_VARIANTS = { good: 'income', bad: 'expense' } as const;

// Em reais a seta sozinha não diz o sentido por escrito.
export const DELTA_AMOUNT_WORDS = { up: 'a mais', down: 'a menos' } as const;
