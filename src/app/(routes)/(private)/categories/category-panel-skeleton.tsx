import { Skeleton } from '@/components/ui/skeleton';

export const CategoryPanelSkeleton = () => (
  <div aria-hidden data-testid="category-panel-skeleton" className="flex flex-1 flex-col gap-3">
    <Skeleton className="h-12 w-44 shrink-0" />
    <Skeleton className="h-10 w-36 shrink-0" />
    <Skeleton className="min-h-[170px] flex-1" />
  </div>
);
