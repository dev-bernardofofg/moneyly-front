import { PANEL_BESIDE_QUERY } from '@/constants/panel.constant';
import type { KeyboardEvent } from 'react';

// Abrir e voltar trocam o foco entre o nome e o "Voltar": com a tecla presa, cada repetição clicaria no
// outro, até o navegador recusar as entradas do histórico.
export const isHeldOnButton = ({ key, repeat, target }: KeyboardEvent): boolean => {
  if (!repeat || (key !== 'Enter' && key !== ' ')) return false;
  return (target as Element).closest('button, [role="button"]') !== null;
};

export const bringIntoView = (element: Element | null, reducedMotion: boolean | null): void => {
  let behavior: ScrollBehavior = 'smooth';
  if (reducedMotion) behavior = 'auto';
  element?.scrollIntoView({ block: 'nearest', behavior });
};

// Abaixo de lg o painel fica sob o gráfico, e o detalhe nasceria fora da tela.
export const revealPanel = (panel: HTMLElement | null, reducedMotion: boolean | null): void => {
  if (window.matchMedia(PANEL_BESIDE_QUERY).matches) return;
  bringIntoView(panel, reducedMotion);
};

// Pelo teclado, o foco que volta tem que estar à vista; pelo toque, a página não se mexe.
export const focusBack = (element: HTMLElement): void => {
  element.focus({ preventScroll: true });
  if (element.matches(':focus-visible')) element.scrollIntoView({ block: 'nearest' });
};
