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

// Sem caminho guardado (link direto), só se sabe do nível em que a pessoa está.
export const parseTrail = (stored: string | null, level: FlowLevel): FlowLevel[] => {
  if (stored === null) return [level];
  return JSON.parse(stored) as FlowLevel[];
};

const positionIn = (trail: FlowLevel[], level: FlowLevel): number =>
  trail.map(levelToParam).lastIndexOf(levelToParam(level));

export const stepTo = (trail: FlowLevel[], level: FlowLevel): FlowStep => {
  const position = positionIn(trail, level);
  const last = trail.length - 1;
  if (position === last) return { action: 'stay' };
  if (position >= 0) return { action: 'back', steps: last - position };
  // Quem entrou por um link não tem "Tudo" atrás: a primeira entrada vira "Tudo".
  if (level.kind === 'all') return { action: 'restart', steps: last };
  return { action: 'push' };
};

// O endereço muda um instante depois da entrada: enquanto não concordam, vale o nível na tela.
export const shownTrail = (trail: FlowLevel[], level: FlowLevel): FlowLevel[] => {
  const position = positionIn(trail, level);
  if (position >= 0) return trail.slice(0, position + 1);
  return [level];
};
