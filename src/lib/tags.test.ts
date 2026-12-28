import { describe, expect, it } from 'vitest';
import { addTags } from './tags';

describe('addTags', () => {
  it('lowercases, trims and splits by comma', () => {
    expect(addTags(['viagem'], ' Reembolso , PRAIA')).toEqual(['viagem', 'reembolso', 'praia']);
  });

  it('ignores blank and repeated tags', () => {
    expect(addTags(['viagem'], ' , Viagem,,')).toEqual(['viagem']);
  });

  it('stops at 5 tags and at 20 characters', () => {
    expect(addTags(['a', 'b', 'c', 'd'], `${'e'.repeat(25)},f`)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e'.repeat(20),
    ]);
  });
});
