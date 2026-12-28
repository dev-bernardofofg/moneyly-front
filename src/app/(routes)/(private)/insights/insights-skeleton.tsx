import { Skeleton } from '@/components/ui/skeleton';
import { INSIGHTS_LOADING_LABEL } from './insights.constant';

export const InsightsSkeleton = () => (
  <>
    <Skeleton className="h-12 w-72 max-w-full" />
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
      <Skeleton className="h-[440px] rounded-2xl" aria-label={INSIGHTS_LOADING_LABEL} />
      <Skeleton className="h-64 rounded-2xl lg:h-full" />
    </div>
  </>
);
