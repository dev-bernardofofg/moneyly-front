'use client';

import type { IFocusedItem } from '@/types/routes-categories.type';
import { useEffect, useRef } from 'react';
import { focusTile } from './category.utils';

// A categoria que passa da prateleira para os cartões (ou volta) é remontada: o foco vai junto.
export const useCategoryFocus = () => {
  const focused = useRef<IFocusedItem | null>(null);

  useEffect(() => {
    const item = focused.current;
    if (!item || item.node.isConnected) return;
    focused.current = null;
    if (document.activeElement === document.body) focusTile(item.id);
  });

  return ({ target }: React.FocusEvent) => {
    focused.current = null;
    const item = target.closest<HTMLElement>('[data-category-item]');
    if (item) focused.current = { node: target, id: item.dataset.categoryItem! };
  };
};
