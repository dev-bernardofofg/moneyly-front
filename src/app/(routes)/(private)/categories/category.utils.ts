import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';

// Categoria do Moneyly não tem dono: o back recusa renomear e só deixa ocultá-la.
export const isGlobalCategory = (category: Category) => category.userId == null;

export const focusTile = (id: string) =>
  document.querySelector<HTMLElement>(`[data-category-tile="${id}"]`)?.focus();
