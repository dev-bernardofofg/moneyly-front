import { CATEGORY_PARAM } from '@/constants/insights.constant';
import { parseAsInsightsCategory } from '@/lib/search-params';
import { PUSHED_STATE_KEY } from './insights.constant';

// Lida na hora do toque: a tela pode ainda não ter desenhado a entrada em que já estamos.
export const addressCategory = (): string | null => {
  const value = new URLSearchParams(window.location.search).get(CATEGORY_PARAM);
  if (value === null) return null;
  return parseAsInsightsCategory.parse(value);
};

export const isPushedEntry = (): boolean => window.history.state?.[PUSHED_STATE_KEY] === true;

export const notPushed = (): boolean => false;

const addressOf = (categoryId: string | null): string => {
  const url = new URL(window.location.href);
  if (categoryId === null) url.searchParams.delete(CATEGORY_PARAM);
  else url.searchParams.set(CATEGORY_PARAM, categoryId);
  return url.href;
};

// Direto no History, sem o setter do nuqs: ele segura e junta os push, e um "voltar" logo em
// seguida sairia da tela. O estado é sempre um objeto novo: com o do Next, ele ignora a mudança.
export const pushCategory = (categoryId: string): void =>
  window.history.pushState({ [PUSHED_STATE_KEY]: true }, '', addressOf(categoryId));

export const replaceCategory = (categoryId: string | null): void =>
  window.history.replaceState({ [PUSHED_STATE_KEY]: isPushedEntry() }, '', addressOf(categoryId));

// O roteador do Next limpa o estado da entrada ao remontar uma tela fora do cache.
export const keepPushedEntry = (): void => {
  if (isPushedEntry() || addressCategory() === null) return;
  window.history.replaceState({ [PUSHED_STATE_KEY]: true }, '', window.location.href);
};
