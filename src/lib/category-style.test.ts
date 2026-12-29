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

  it('gives the six grey Moneyly categories a series colour', () => {
    expect(categoryStyle('Moradia').color).toBe('var(--series-2)');
    expect(categoryStyle('Compras').color).toBe('var(--series-4)');
    expect(categoryStyle('Saúde').color).toBe('var(--series-5)');
    expect(categoryStyle('Educação').color).toBe('var(--series-1)');
    expect(categoryStyle('Vestuário').color).toBe('var(--series-6)');
    expect(categoryStyle('Presentes').color).toBe('var(--series-3)');
  });

  it('keeps Outros and Emergências neutral', () => {
    const neutral = categoryStyle('Aquário').color;

    expect(categoryStyle('Outros').color).toBe(neutral);
    expect(categoryStyle('Emergências').color).toBe(neutral);
  });
});
