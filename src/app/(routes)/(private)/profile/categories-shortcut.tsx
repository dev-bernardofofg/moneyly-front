'use client';

import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { ROUTES } from '@/lib/routes';
import { TableProperties } from 'lucide-react';
import {
  ADD_CATEGORY_LABEL,
  APP_CATEGORIES_LABEL,
  CATEGORIES_SHORTCUT_TITLE,
  OWN_CATEGORIES_LABEL,
} from './profile.constant';
import { categoryCounts, shortcutState, toShortcutQuery } from './profile.helpers';
import { ShortcutBlock } from './shortcut-block';
import { ShortcutTile } from './shortcut-tile';

export const CategoriesShortcut = () => {
  // Sem parâmetros: com page ou limit o back pagina e a contagem sairia parcial.
  const categories = useGetCategories();
  let counts = categoryCounts([]);
  if (categories.data) counts = categoryCounts(categories.data.data);

  return (
    <ShortcutTile
      title={CATEGORIES_SHORTCUT_TITLE}
      href={ROUTES.CATEGORIES}
      Icon={TableProperties}
      state={shortcutState(toShortcutQuery(categories))}
      onRetry={() => void categories.refetch()}
    >
      <div className="flex min-h-0 flex-1 gap-1">
        {counts.own === 0 ? (
          <ShortcutBlock tone="empty">{ADD_CATEGORY_LABEL}</ShortcutBlock>
        ) : (
          <ShortcutBlock tone="highlight" weight={counts.own}>
            <b className="text-base font-bold tabular-nums">{counts.own}</b>
            <span>{OWN_CATEGORIES_LABEL}</span>
          </ShortcutBlock>
        )}
        {counts.app > 0 && (
          <ShortcutBlock tone="muted" weight={counts.own === 0 ? 2 : counts.app}>
            <b className="text-base font-bold tabular-nums">{counts.app}</b>
            <span>{APP_CATEGORIES_LABEL}</span>
          </ShortcutBlock>
        )}
      </div>
    </ShortcutTile>
  );
};
