import type { ICategoryShelfProps } from '@/types/routes-categories.type';
import { CategoryShelfTile } from './category-shelf-tile';
import {
  HIDDEN_LABEL,
  SHELF_GRID_CLASS,
  SHELF_TITLE,
  SHELF_UNKNOWN_TITLE,
} from './category.constant';
import { isTileLoading } from './category.helpers';
import { HiddenCategories } from './hidden-categories';

export const CategoryShelf = ({
  tiles,
  selectedId,
  periodId,
  loading,
  isUnknown,
  onSelect,
  hidden,
}: ICategoryShelfProps) => {
  let title = SHELF_TITLE;
  if (isUnknown) title = SHELF_UNKNOWN_TITLE;
  const hasTiles = tiles.length > 0;
  let label = HIDDEN_LABEL;
  if (hasTiles) label = title;

  return (
    <section className="shrink-0">
      {hasTiles && <h2 className="mb-2 text-[13px] font-medium text-muted-foreground">{title}</h2>}
      <ul aria-label={label} className={SHELF_GRID_CLASS}>
        {tiles.map((tile) => (
          <CategoryShelfTile
            key={tile.id}
            tile={tile}
            isSelected={tile.id === selectedId}
            isLoading={isTileLoading(tile, loading)}
            periodId={periodId}
            onSelect={onSelect}
          />
        ))}
        <HiddenCategories {...hidden} />
      </ul>
    </section>
  );
};
