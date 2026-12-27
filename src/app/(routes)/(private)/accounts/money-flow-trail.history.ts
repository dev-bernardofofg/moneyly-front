import type { FlowLevel } from '@/types/routes-accounts.type';
import { MONEY_FLOW_PARAM } from './accounts.constant';
import { TRAIL_STATE_KEY } from './money-flow.constant';
import { levelToParam } from './money-flow-trail.helpers';

// Cada entrada do histórico guarda o próprio caminho: ele continua certo depois de recarregar,
// voltar e avançar. Texto, e não a lista, porque o navegador pode devolver uma cópia nova a cada leitura.
export const storedTrail = (): string | null => {
  const stored: unknown = window.history.state?.[TRAIL_STATE_KEY];
  if (typeof stored !== 'string') return null;
  return stored;
};

export const noStoredTrail = (): null => null;

export const onEntryChange = (notify: () => void) => {
  window.addEventListener('popstate', notify);
  return () => window.removeEventListener('popstate', notify);
};

const lastParam = (trail: FlowLevel[]): string | null => levelToParam(trail[trail.length - 1]);

const addressOf = (trail: FlowLevel[]): string => {
  const url = new URL(window.location.href);
  const param = lastParam(trail);
  if (param === null) url.searchParams.delete(MONEY_FLOW_PARAM);
  else url.searchParams.set(MONEY_FLOW_PARAM, param);
  return url.href;
};

const stateOf = (trail: FlowLevel[]) => ({ [TRAIL_STATE_KEY]: JSON.stringify(trail) });

// Direto no History, sem o setter do nuqs: ele segura e junta os push, e um history.go() no meio
// contaria entradas que ainda não existem.
export const pushTrail = (trail: FlowLevel[]): void =>
  window.history.pushState(stateOf(trail), '', addressOf(trail));

export const replaceTrail = (trail: FlowLevel[]): void =>
  window.history.replaceState(stateOf(trail), '', addressOf(trail));

// O roteador do Next limpa o estado da entrada ao remontar uma tela fora do cache. Só completa a
// que está sem caminho e é mesmo deste nível: nunca por cima de outra.
export const keepTrail = (trail: FlowLevel[]): void => {
  if (storedTrail() !== null) return;
  const param = new URLSearchParams(window.location.search).get(MONEY_FLOW_PARAM);
  if (param === lastParam(trail)) replaceTrail(trail);
};
