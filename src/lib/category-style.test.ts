import { describe, expect, it } from 'vitest';
import { categoryStyle } from './category-style';

describe('categoryStyle', () => {
  it('gives known categories their own color and icon', () => {
    expect(categoryStyle('Contas').color).toBe('var(--series-1)');
    expect(categoryStyle('Contas').Icon).not.toBe(categoryStyle('Lazer').Icon);
  });

  it('uses one neutral style for a category the person created', () => {
    expect(categoryStyle('Aquário')).toBe(categoryStyle('constructor'));
  });
});
