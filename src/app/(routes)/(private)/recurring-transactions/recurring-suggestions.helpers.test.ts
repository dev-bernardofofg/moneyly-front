import type { RecurringSuggestion } from '@/api/generated';
import { describe, expect, it } from 'vitest';
import {
  describeSeen,
  registeredLabel,
  registerLabel,
  suggestionsTitle,
  toSuggestionPayload,
} from './recurring-suggestions.helpers';

const suggestion = (overrides: Partial<RecurringSuggestion> = {}): RecurringSuggestion => ({
  key: 'aluguel exemplo',
  type: 'expense',
  title: 'Aluguel Exemplo',
  amount: 150000,
  minAmount: 150000,
  maxAmount: 150000,
  categoryId: 'c1',
  accountId: 'a1',
  frequency: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  occurrences: 2,
  lastDate: '2026-11-05T03:00:00.000Z',
  isMissing: false,
  isSuggested: true,
  ...overrides,
});

const seen = (overrides: Partial<RecurringSuggestion>) =>
  describeSeen(suggestion(overrides)).replace(/\u00a0/g, ' ');

describe('describeSeen', () => {
  it.each<[string, Partial<RecurringSuggestion>]>([
    ['2 meses seguidos', {}],
    ['3 meses, de R$ 6.000 a R$ 9.000', { occurrences: 3, minAmount: 600000, maxAmount: 900000 }],
    // Só centavos de diferença: a faixa repetiria o mesmo número.
    ['2 meses seguidos', { minAmount: 150010, maxAmount: 150040 }],
    ['2 meses, mas não veio em dezembro', { isMissing: true }],
    ['2 meses, mas não veio em janeiro', { isMissing: true, lastDate: '2026-12-31T03:00:00.000Z' }],
    ['4 vezes, toda semana', { frequency: 'weekly', occurrences: 4 }],
    [
      '4 vezes, toda semana, mas não veio na última',
      { frequency: 'weekly', occurrences: 4, isMissing: true },
    ],
    ['3 anos seguidos', { frequency: 'yearly', occurrences: 3 }],
    [
      '3 anos seguidos, mas não veio em 2026',
      {
        frequency: 'yearly',
        occurrences: 3,
        isMissing: true,
        lastDate: '2025-03-05T03:00:00.000Z',
      },
    ],
  ])('says "%s"', (expected, overrides) => {
    expect(seen(overrides)).toBe(expected);
  });
});

describe('suggestion labels', () => {
  it('agrees with the number', () => {
    expect([0, 1, 7].map(registerLabel)).toEqual([
      'Cadastrar marcadas',
      'Cadastrar 1 marcada',
      'Cadastrar 7 marcadas',
    ]);
    expect([1, 7].map(registeredLabel)).toEqual([
      '1 recorrente cadastrada',
      '7 recorrentes cadastradas',
    ]);
    expect([1, 3].map(suggestionsTitle)).toEqual([
      'Achei 1 que se repete nos seus lançamentos',
      'Achei 3 que se repetem nos seus lançamentos',
    ]);
  });
});

describe('toSuggestionPayload', () => {
  it('sends the edited amount, the last date untouched and only the day it has', () => {
    const source = suggestion();

    expect(toSuggestionPayload({ source, amount: 160000 })).toStrictEqual({
      key: 'aluguel exemplo',
      type: 'expense',
      title: 'Aluguel Exemplo',
      amount: 160000,
      categoryId: 'c1',
      accountId: 'a1',
      frequency: 'monthly',
      lastDate: '2026-11-05T03:00:00.000Z',
      dayOfMonth: 5,
    });
  });

  it('sends the weekday of a weekly one, sunday included', () => {
    const source = suggestion({ frequency: 'weekly', dayOfMonth: null, dayOfWeek: 0 });

    const payload = toSuggestionPayload({ source, amount: source.amount });

    expect(payload.dayOfWeek).toBe(0);
    expect(payload).not.toHaveProperty('dayOfMonth');
  });
});
