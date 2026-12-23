import { describe, expect, it } from 'vitest';
import { FN_UTILS_STRING } from './string';

describe('avatarUser', () => {
  it('uses the first letters of the first two words', () => {
    expect(FN_UTILS_STRING.avatarUser('ana maria souza')).toBe('AM');
    expect(FN_UTILS_STRING.avatarUser('bia')).toBe('B');
  });
});

describe('formatMoneyInputToCents', () => {
  it('turns the masked text into cents', () => {
    expect(FN_UTILS_STRING.formatMoneyInputToCents('1.234,56')).toBe(123456);
    expect(FN_UTILS_STRING.formatMoneyInputToCents('0,05')).toBe(5);
  });

  it('treats an empty field as zero', () => {
    expect(FN_UTILS_STRING.formatMoneyInputToCents('')).toBe(0);
  });

  it('ignores a minus sign unless negatives are allowed', () => {
    expect(FN_UTILS_STRING.formatMoneyInputToCents('-10,00')).toBe(1000);
    expect(FN_UTILS_STRING.formatMoneyInputToCents('-10,00', true)).toBe(-1000);
  });

  it('never returns negative zero', () => {
    expect(Object.is(FN_UTILS_STRING.formatMoneyInputToCents('-', true), 0)).toBe(true);
  });
});

describe('formatCentsToMoneyInput', () => {
  it('shows cents as the masked text', () => {
    expect(FN_UTILS_STRING.formatCentsToMoneyInput(123456)).toBe('1.234,56');
    expect(FN_UTILS_STRING.formatCentsToMoneyInput(0)).toBe('0,00');
  });

  it('leaves the field empty when there is no value', () => {
    expect(FN_UTILS_STRING.formatCentsToMoneyInput(null)).toBe('');
    expect(FN_UTILS_STRING.formatCentsToMoneyInput(undefined)).toBe('');
    expect(FN_UTILS_STRING.formatCentsToMoneyInput(Number.NaN)).toBe('');
  });
});
