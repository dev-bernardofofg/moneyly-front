import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import { CATEGORY_PANEL_QUERY } from './category.constant';

// Categoria do Moneyly não tem dono: o back recusa renomear e só deixa ocultá-la.
export const isGlobalCategory = (category: Category) => category.userId == null;

export const focusTile = (id: string) =>
  document.querySelector<HTMLElement>(`[data-category-tile="${id}"]`)?.focus();

// Há largura para o painel ao lado; abaixo disso o detalhe abre na folha.
export const isPanelWide = () => window.matchMedia(CATEGORY_PANEL_QUERY).matches;

export const onPanelWidthChange = (onChange: () => void) => {
  const media = window.matchMedia(CATEGORY_PANEL_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

// No servidor não há largura: o painel só entra no navegador.
export const notPanelWide = () => false;
