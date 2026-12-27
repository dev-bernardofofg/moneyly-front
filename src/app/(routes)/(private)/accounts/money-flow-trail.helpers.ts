import type { FlowLevel, FlowStep } from '@/types/routes-accounts.type';
import { ALL_LEVEL } from './money-flow.constant';

export const levelToParam = (level: FlowLevel): string | null => {
  if (level.kind === 'all') return null;
  if (level.kind === 'account') return level.accountId;
  return level.kind;
};

export const paramToLevel = (param: string | null, accountIds: string[]): FlowLevel => {
  if (param === 'income' || param === 'expenses' || param === 'bills') return { kind: param };
  if (param && accountIds.includes(param)) return { kind: 'account', accountId: param };
  return ALL_LEVEL;
};

const positionIn = (trail: FlowLevel[], level: FlowLevel): number =>
  trail.map(levelToParam).lastIndexOf(levelToParam(level));

// "stay" é trocar o nível no lugar: nada a empilhar nem para onde voltar.
export const stepTo = (trail: FlowLevel[], level: FlowLevel): FlowStep => {
  const position = positionIn(trail, level);
  const steps = trail.length - 1 - position;
  if (position >= 0 && steps === 0) return { action: 'stay' };
  if (position >= 0) return { action: 'back', steps };
  if (level.kind === 'all') return { action: 'stay' };
  return { action: 'push' };
};

export const nextTrail = (trail: FlowLevel[], level: FlowLevel): FlowLevel[] => {
  const position = positionIn(trail, level);
  if (position >= 0) return trail.slice(0, position + 1);
  if (stepTo(trail, level).action === 'push') return [...trail, level];
  return [...trail.slice(0, -1), level];
};
