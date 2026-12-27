import type { FlowLevel } from '@/types/routes-accounts.type';
import { describe, expect, it } from 'vitest';
import { levelToParam, nextTrail, paramToLevel, stepTo } from './money-flow-trail.helpers';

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

  it('stays to replace in place when opened by a link', () => {
    expect(stepTo([nu], ALL)).toEqual({ action: 'stay' });
    expect(stepTo([ALL, nu], nu)).toEqual({ action: 'stay' });
  });
});

describe('nextTrail', () => {
  it('cuts the trail at a level it already has', () => {
    expect(nextTrail([ALL, nu, box], nu)).toEqual([ALL, nu]);
    expect(nextTrail([ALL, nu], nu)).toEqual([ALL, nu]);
    expect(nextTrail([ALL, nu, box], ALL)).toEqual([ALL]);
  });

  // Quem empilha é o open(): nível que chega de fora não diz quantas entradas há atrás.
  it('starts a new trail on a level it does not have', () => {
    expect(nextTrail([ALL, nu], box)).toEqual([box]);
    expect(nextTrail([nu, box], ALL)).toEqual([ALL]);
    expect(nextTrail([], nu)).toEqual([nu]);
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
