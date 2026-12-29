import { describe, expect, it } from 'vitest';
import { categoryTile } from './category.fixtures';
import { chooseTarget, shelfNote } from './category-view.helpers';

const groups = {
  cards: [categoryTile({ id: 'food' })],
  shelf: [categoryTile({ id: 'pets', amount: 0 })],
};

describe('chooseTarget', () => {
  it.each([
    ['nothing chosen', null, false, 'food'],
    ['a chosen one still on screen', 'pets', false, 'pets'],
    ['the open bill chosen', 'undetailed', true, 'undetailed'],
    ['the open bill gone in the new period', 'undetailed', false, 'food'],
  ])('with %s', (_, keptId, hasUndetailed, expected) => {
    expect(chooseTarget({ keptId, groups, hasUndetailed })).toBe(expected);
  });

  it('takes the open bill before the shelf and nothing when there is nothing', () => {
    const still = { cards: [], shelf: groups.shelf };

    expect(chooseTarget({ keptId: null, groups: still, hasUndetailed: true })).toBe('undetailed');
    expect(
      chooseTarget({ keptId: null, groups: { cards: [], shelf: [] }, hasUndetailed: false })
    ).toBeNull();
  });
});

describe('chooseTarget while the incomes load', () => {
  const still = { cards: [], shelf: groups.shelf };

  it('chooses nothing until there is a target, but keeps what the person chose', () => {
    const waiting = { groups: still, hasUndetailed: false, isAwaiting: true };

    expect(chooseTarget({ ...waiting, keptId: null })).toBeNull();
    expect(chooseTarget({ ...waiting, keptId: 'pets' })).toBe('pets');
  });
});

describe('shelfNote', () => {
  it.each([
    [{ amount: 0, average: 19200 }, 'média R$ 192'],
    [{ kind: 'unused' as const, amount: 0, average: null }, 'nunca usada'],
    [{ amount: 0, average: null }, 'sem movimento'],
    [{ amount: null }, '—'],
    [{ amount: 0, otherAmount: 7000 }, 'Também entrou R$ 70'],
    [{ kind: 'income' as const, amount: 0, otherAmount: 7000 }, 'Também saiu R$ 70'],
  ])('says %o', (tile, note) => {
    expect(shelfNote(categoryTile(tile)).replace(/\s/g, ' ')).toBe(note);
  });
});
