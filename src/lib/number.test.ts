import { describe, expect, it } from 'vitest';
import { FN_UTILS_NUMBERS } from './number';

const NBSP = '\u00a0';

describe('formatCurrency', () => {
  it('shows cents as reais', () => {
    expect(FN_UTILS_NUMBERS.formatCurrency(1050)).toBe(`R$${NBSP}10,50`);
    expect(FN_UTILS_NUMBERS.formatCurrency(123456789)).toBe(`R$${NBSP}1.234.567,89`);
    expect(FN_UTILS_NUMBERS.formatCurrency(0)).toBe(`R$${NBSP}0,00`);
  });

  it('marks a negative amount with the typographic minus', () => {
    expect(FN_UTILS_NUMBERS.formatCurrency(-1050)).toBe(`−R$${NBSP}10,50`);
  });

  it('shows zero for a value that is not a number', () => {
    expect(FN_UTILS_NUMBERS.formatCurrency(Number.NaN)).toBe(`R$${NBSP}0,00`);
    expect(FN_UTILS_NUMBERS.formatCurrency(Number.POSITIVE_INFINITY)).toBe(`R$${NBSP}0,00`);
  });
});

describe('formatWholeAmount', () => {
  it('drops the cents and keeps the thousands separator', () => {
    expect(FN_UTILS_NUMBERS.formatWholeAmount(124000)).toBe('1.240');
    expect(FN_UTILS_NUMBERS.formatWholeAmount(4115)).toBe('41');
  });
});

describe('shortAmount', () => {
  it('shortens to fit a column', () => {
    expect(FN_UTILS_NUMBERS.shortAmount(728523)).toBe('7,3 mil');
    expect(FN_UTILS_NUMBERS.shortAmount(95934)).toBe('959');
    expect(FN_UTILS_NUMBERS.shortAmount(99960)).toBe('1 mil');
    expect(FN_UTILS_NUMBERS.shortAmount(-150000)).toBe('−1,5 mil');
  });

  it('switches to millions before the label grows', () => {
    expect(FN_UTILS_NUMBERS.shortAmount(123456789)).toBe('1,2 mi');
    expect(FN_UTILS_NUMBERS.shortAmount(99999999)).toBe('1 mi');
    expect(FN_UTILS_NUMBERS.shortAmount(-250000000)).toBe('−2,5 mi');
    expect(FN_UTILS_NUMBERS.shortAmount(99990000)).toBe('999,9 mil');
  });
});

describe('formatPercentage', () => {
  it('uses two decimals and a comma', () => {
    expect(FN_UTILS_NUMBERS.formatPercentage(12.5)).toBe('12,50%');
    expect(FN_UTILS_NUMBERS.formatPercentage(0)).toBe('0,00%');
  });

  it('shows zero for a value that is not a number', () => {
    expect(FN_UTILS_NUMBERS.formatPercentage(Number.NaN)).toBe('0,00%');
  });
});

describe('formatInstallments', () => {
  it('shows progress for a plan with a fixed number of installments', () => {
    expect(FN_UTILS_NUMBERS.formatInstallments(3, 12)).toBe('3 de 12 parcelas');
    expect(FN_UTILS_NUMBERS.formatInstallments(undefined, 12)).toBe('0 de 12 parcelas');
  });

  it('calls a plan without a total recurring', () => {
    expect(FN_UTILS_NUMBERS.formatInstallments(3, null)).toBe('Recorrente');
    expect(FN_UTILS_NUMBERS.formatInstallments(3)).toBe('Recorrente');
  });
});
