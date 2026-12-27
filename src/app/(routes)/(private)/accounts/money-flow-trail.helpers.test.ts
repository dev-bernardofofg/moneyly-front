import type { FlowLevel } from '@/types/routes-accounts.type';
import { describe, expect, it } from 'vitest';
import {
  levelToParam,
  paramToLevel,
  parseTrail,
  shownTrail,
  stepTo,
} from './money-flow-trail.helpers';

const ALL: FlowLevel = { kind: 'all' };
const nu: FlowLevel = { kind: 'account', accountId: 'nu' };
const box: FlowLevel = { kind: 'account', accountId: 'box' };

describe('stepTo', () => {
  it('pushes a level that is not in the trail', () => {
    expect(stepTo([ALL, nu], box)).toEqual({ action: 'push' });
  });

  it('goes back to a level already in the trail', () => {
    expect(stepTo([ALL, nu, box], { kind: 'account', accountId: 'nu' })).toEqual({
      action: 'back',
      steps: 1,
    });
    expect(stepTo([ALL, nu, box], ALL)).toEqual({ action: 'back', steps: 2 });
  });

  it('stays on the level it is already in', () => {
    expect(stepTo([ALL, nu], nu)).toEqual({ action: 'stay' });
    expect(stepTo([ALL], ALL)).toEqual({ action: 'stay' });
  });

  it('restarts from the first entry when opened by a link, with no "Tudo" behind', () => {
    expect(stepTo([nu], ALL)).toEqual({ action: 'restart', steps: 0 });
    expect(stepTo([nu, box], ALL)).toEqual({ action: 'restart', steps: 1 });
  });
});

describe('parseTrail', () => {
  it('reads what the entry kept', () => {
    expect(parseTrail(JSON.stringify([ALL, nu, box]), box)).toEqual([ALL, nu, box]);
  });

  it('knows only the level on screen when the entry kept nothing', () => {
    expect(parseTrail(null, nu)).toEqual([nu]);
  });
});

describe('shownTrail', () => {
  it('goes up to the level on screen', () => {
    expect(shownTrail([ALL, nu, box], box)).toEqual([ALL, nu, box]);
    expect(shownTrail([ALL, nu, box], nu)).toEqual([ALL, nu]);
  });

  it('shows only the level while the entry is of another one', () => {
    expect(shownTrail([ALL, nu], box)).toEqual([box]);
  });
});

describe('level in the URL', () => {
  it('writes and reads each level', () => {
    const levels: FlowLevel[] = [{ kind: 'income' }, { kind: 'expenses' }, { kind: 'bills' }, nu];

    for (const level of levels) {
      expect(paramToLevel(levelToParam(level), ['nu'])).toEqual(level);
    }
    expect(levelToParam(ALL)).toBeNull();
    expect(paramToLevel(null, ['nu'])).toEqual(ALL);
  });

  it('falls back to all on an unknown account', () => {
    expect(paramToLevel('conta-que-nao-existe', ['nu'])).toEqual(ALL);
  });
});
