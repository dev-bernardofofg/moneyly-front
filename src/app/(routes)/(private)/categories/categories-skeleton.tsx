import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  CARD_GRID_CLASS,
  CARD_SKELETON_IDS,
  CATEGORIES_LOADING_LABEL,
  CATEGORY_COLUMN_CLASS,
  CATEGORY_LAYOUT_CLASS,
  CATEGORY_PANEL_CLASS,
  SHELF_GRID_CLASS,
  SHELF_SKELETON_IDS,
} from './category.constant';

export const CategoriesSkeleton = () => (
  <div role="status" aria-label={CATEGORIES_LOADING_LABEL} className={CATEGORY_LAYOUT_CLASS}>
    <div className={CATEGORY_COLUMN_CLASS}>
      <Skeleton className="h-[82px] shrink-0 rounded-[18px]" />
      <div className={cn(CARD_GRID_CLASS, '[--rows:2]')}>
        {CARD_SKELETON_IDS.map((id) => (
          <Skeleton key={id} className="rounded-[18px]" />
        ))}
      </div>
      <div className={cn(SHELF_GRID_CLASS, 'shrink-0')}>
        {SHELF_SKELETON_IDS.map((id) => (
          <Skeleton key={id} className="h-24 rounded-[14px]" />
        ))}
      </div>
    </div>
    <div className={cn(CATEGORY_PANEL_CLASS, 'gap-3')}>
      <Skeleton className="h-12 w-44 shrink-0" />
      <Skeleton className="h-10 w-36 shrink-0" />
      <Skeleton className="min-h-[170px] flex-1" />
    </div>
  </div>
);
