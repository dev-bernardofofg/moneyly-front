import type { Category } from '@/api/generated';
import { describe, expect, it } from 'vitest';
import { categoryOptions, findByCategoryName, withUnnamedCategory } from './category-options';

const categories = [
  { id: 'c1', name: 'Mercado' },
  { id: 'c2', name: 'Lazer' },
] as Category[];

describe('categoryOptions', () => {
  it('adds the hidden current category to the options', () => {
    expect(categoryOptions(categories, { id: 'h1', name: 'Pets' })).toEqual([
      { label: 'Mercado', value: 'c1' },
      { label: 'Lazer', value: 'c2' },
      { label: 'Pets (oculta)', value: 'h1' },
    ]);
  });

  it('does not duplicate a visible one', () => {
    expect(categoryOptions(categories, { id: 'c2', name: 'Lazer' })).toEqual([
      { label: 'Mercado', value: 'c1' },
      { label: 'Lazer', value: 'c2' },
    ]);
  });

  it('lists only the visible ones without a current category', () => {
    expect(categoryOptions(categories, undefined)).toHaveLength(2);
  });
});

describe('findByCategoryName', () => {
  it('finds a name ignoring case and spaces', () => {
    expect(findByCategoryName(categories, '  LAZER ')?.id).toBe('c2');
  });

  it('does not find part of a name', () => {
    expect(findByCategoryName(categories, 'Laz')).toBeUndefined();
  });
});

describe('withUnnamedCategory', () => {
  const options = [{ label: 'Mercado', value: 'c1' }];

  it('adds a generic option for an id without a name', () => {
    expect(withUnnamedCategory(options, 'h1')).toEqual([
      ...options,
      { label: 'Categoria oculta', value: 'h1' },
    ]);
  });

  it('keeps the options that already have the id', () => {
    expect(withUnnamedCategory(options, 'c1')).toEqual(options);
  });
});
