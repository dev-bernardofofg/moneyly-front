import { describe, expect, it } from 'vitest';
import { changedAccountId } from './account-field.helpers';

describe('changedAccountId', () => {
  it('sends nothing when the account was not changed, so a removed account does not fail the edit', () => {
    expect(changedAccountId('conta-removida', 'conta-removida')).toBeUndefined();
  });

  it('sends the new account when the user picked another one', () => {
    expect(changedAccountId('conta-nova', 'conta-removida')).toBe('conta-nova');
  });

  it('treats an unset account on both sides as unchanged', () => {
    expect(changedAccountId('', undefined)).toBeUndefined();
    expect(changedAccountId(undefined, null)).toBeUndefined();
  });

  it('clears the account when the field was emptied', () => {
    expect(changedAccountId('', 'conta')).toBeNull();
  });
});
