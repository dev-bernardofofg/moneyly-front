import { describe, expect, it } from 'vitest';
import {
  cardBillsHref,
  parseAsDay,
  parseAsInsightsCategory,
  parseAsUuid,
  transactionFilterParams,
  transactionsHref,
} from './search-params';

const ACCOUNT = '3f2b8c1e-5a4d-4e8a-9b1f-2c6d7e8f9a0b';
const CATEGORY = '7a1c9d2e-3b4f-4a6c-8d5e-1f0a2b3c4d5e';

describe('transactionsHref', () => {
  it('builds the link with type, account and category', () => {
    expect(transactionsHref({ type: 'expense', account: ACCOUNT, category: CATEGORY })).toBe(
      `/transactions?type=expense&account=${ACCOUNT}&category=${CATEGORY}`
    );
  });

  it('has no query without filters', () => {
    expect(transactionsHref({})).toBe('/transactions');
  });
});

describe('cardBillsHref', () => {
  it('builds the link with card and due day', () => {
    expect(cardBillsHref({ card: ACCOUNT, due: '2026-12-07' })).toBe(
      `/card-bills?card=${ACCOUNT}&due=2026-12-07`
    );
  });
});

describe('search param parsers', () => {
  it('accepts only UUIDs', () => {
    expect(parseAsUuid.parse(ACCOUNT)).toBe(ACCOUNT);
    expect(parseAsUuid.parse('lixo')).toBeNull();
    expect(parseAsUuid.parse(`${ACCOUNT}x`)).toBeNull();
  });

  it('accepts only real days written as yyyy-MM-dd', () => {
    expect(parseAsDay.parse('2026-12-07')).toBe('2026-12-07');
    expect(parseAsDay.parse('2026-02-31')).toBeNull();
    expect(parseAsDay.parse('07/12/2026')).toBeNull();
    expect(parseAsDay.parse('2026-12-07T03:00:00.000Z')).toBeNull();
  });

  it('accepts only income and expense as type', () => {
    expect(transactionFilterParams.type.parse('income')).toBe('income');
    expect(transactionFilterParams.type.parse('lixo')).toBeNull();
  });
});

describe('parseAsInsightsCategory', () => {
  it.each([CATEGORY, 'others', 'undetailed'])('accepts %s', (value) => {
    expect(parseAsInsightsCategory.parse(value)).toBe(value);
  });

  it.each(['lixo', 'card-unposted', 'upcoming', ''])('reads "%s" as nothing', (value) => {
    expect(parseAsInsightsCategory.parse(value)).toBeNull();
  });
});
