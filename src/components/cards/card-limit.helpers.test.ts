import { describe, expect, it } from 'vitest';
import { limitUsedPct } from './card-limit.helpers';

describe('limitUsedPct', () => {
  it('rounds the used share and has none without a limit', () => {
    expect(limitUsedPct({ total: 1101000, used: 530929, available: 0 })).toBe(48);
    expect(limitUsedPct({ total: 0, used: 100, available: 0 })).toBeNull();
    expect(limitUsedPct(null)).toBeNull();
  });
});
