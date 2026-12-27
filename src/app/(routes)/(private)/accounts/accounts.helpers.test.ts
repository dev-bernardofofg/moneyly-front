import type { Account } from '@/api/generated/types/Account';
import { describe, expect, it } from 'vitest';
import { dataThroughLabel } from './accounts.helpers';

const account = (extra: Partial<Account>) => extra as Account;
const through = '2026-12-13T15:00:00.000Z';

describe('dataThroughLabel', () => {
  it('says until when the data goes, and that it is late, when stale', () => {
    expect(dataThroughLabel(account({ freshness: 'stale', dataThrough: through }))).toEqual({
      text: 'dados até 13/12',
      late: true,
    });
  });

  it('says there is no data, and that it is late, when empty', () => {
    expect(dataThroughLabel(account({ freshness: 'empty', dataThrough: null }))).toEqual({
      text: 'sem dados',
      late: true,
    });
  });

  it('is not late when fresh', () => {
    expect(dataThroughLabel(account({ freshness: 'fresh', dataThrough: through }))).toEqual({
      text: 'dados até 13/12',
      late: false,
    });
  });

  it('says nothing without freshness', () => {
    expect(dataThroughLabel(account({ dataThrough: through }))).toBeNull();
  });
});
