import { describe, expect, it } from 'vitest';
import { FN_UTILS_STRING } from '@/lib/string';
import { maskMoney } from './base-input.helpers';

describe('maskMoney', () => {
  it.each([
    ['5', '0,05'],
    ['50', '0,50'],
    ['500', '5,00'],
    ['123456', '1.234,56'],
    ['999999999', '9.999.999,99'],
  ])('shows the digits %s as cents: %s', (typed, shown) => {
    expect(maskMoney(typed)).toBe(shown);
  });

  it('keeps the cents reading while the user keeps typing', () => {
    expect(maskMoney('0,05' + '2')).toBe('0,52');
    expect(maskMoney('0,52' + '3')).toBe('5,23');
  });

  it('empties the field once every digit was erased', () => {
    expect(maskMoney('0,0')).toBe('');
    expect(maskMoney('')).toBe('');
    expect(maskMoney('abc')).toBe('');
  });

  it('keeps a zero typed on purpose', () => {
    expect(maskMoney('0')).toBe('0,00');
    expect(maskMoney('000')).toBe('0,00');
  });

  it('keeps the minus sign when negatives are allowed', () => {
    expect(maskMoney('-5', true)).toBe('-0,05');
    expect(maskMoney('-5')).toBe('0,05');
  });

  it.each(['5', '50', '500', '1234'])('shows exactly what is sent to the API for %s', (typed) => {
    const shown = maskMoney(typed);
    const cents = FN_UTILS_STRING.formatMoneyInputToCents(shown);

    expect(cents).toBe(Number(typed));
    expect(FN_UTILS_STRING.formatCentsToMoneyInput(cents)).toBe(shown);
  });
});
