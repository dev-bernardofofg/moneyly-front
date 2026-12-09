import {
  PAGINATION_MAX_VISIBLE_PAGES,
  PAGINATION_WINDOW_SIZE,
} from '@/components/pagination/pagination.constant';
import type { PaginationItem } from '@/types/components-pagination.type';

export const getPaginationItems = (page: number, totalPages: number): PaginationItem[] => {
  if (totalPages <= PAGINATION_MAX_VISIBLE_PAGES) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const windowStart = Math.min(Math.max(page - 1, 1), totalPages - PAGINATION_WINDOW_SIZE + 1);
  const pages = new Set<number>([1, totalPages]);
  for (let offset = 0; offset < PAGINATION_WINDOW_SIZE; offset++) {
    pages.add(windowStart + offset);
  }

  const items: PaginationItem[] = [];
  let previous = 0;
  for (const current of [...pages].sort((a, b) => a - b)) {
    if (current - previous === 2) items.push(previous + 1);
    else if (current - previous > 2) items.push('ellipsis');
    items.push(current);
    previous = current;
  }

  return items;
};
