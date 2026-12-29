import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  CATEGORIES_LOADING_LABEL,
  CATEGORY_GRID_CLASS,
  CATEGORY_LAYOUT_CLASS,
  CATEGORY_PANEL_CLASS,
  CATEGORY_PERIOD_CELL_CLASS,
  CATEGORY_SKELETON_IDS,
} from './category.constant';

export const CategoriesSkeleton = () => (
  <div role="status" aria-label={CATEGORIES_LOADING_LABEL} className={CATEGORY_LAYOUT_CLASS}>
    <div className={CATEGORY_GRID_CLASS}>
      <Skeleton className={cn('rounded-2xl', CATEGORY_PERIOD_CELL_CLASS)} />
      {CATEGORY_SKELETON_IDS.map((id) => (
        <Skeleton key={id} className="rounded-2xl" />
      ))}
    </div>
    <div className={cn(CATEGORY_PANEL_CLASS, 'gap-3')}>
      <Skeleton className="h-10 w-40 shrink-0" />
      <Skeleton className="h-9 w-32 shrink-0" />
      <Skeleton className="min-h-[170px] flex-1" />
    </div>
  </div>
);
