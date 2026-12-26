const BRL_CURRENCY_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const BRL_DECIMAL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const BRL_WHOLE_FORMATTER = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

const HYPHEN_MINUS = '-';
const MINUS_SIGN = '−';

export const FN_UTILS_NUMBERS = {
  // Dinheiro trafega em centavos (1050 = R$ 10,50). Negativo usa o menos tipográfico (U+2212).
  formatCurrency: (cents: number): string =>
    BRL_CURRENCY_FORMATTER.format(Number.isFinite(cents) ? cents / 100 : 0).replace(
      HYPHEN_MINUS,
      MINUS_SIGN
    ),

  // Para espaço apertado, como a célula do calendário: o valor exato fica no detalhe.
  formatWholeAmount: (cents: number): string =>
    BRL_WHOLE_FORMATTER.format(Number.isFinite(cents) ? cents / 100 : 0).replace(
      HYPHEN_MINUS,
      MINUS_SIGN
    ),

  formatPercentage: (value: number): string => {
    if (!Number.isFinite(value)) return '0,00%';
    return `${BRL_DECIMAL_FORMATTER.format(value)}%`;
  },

  formatInstallments: (
    executedInstallments?: number,
    totalInstallments?: number | null
  ): string => {
    if (totalInstallments == null) return 'Recorrente';
    let executed = 0;
    if (executedInstallments != null) executed = executedInstallments;
    return `${executed} de ${totalInstallments} parcelas`;
  },
};
