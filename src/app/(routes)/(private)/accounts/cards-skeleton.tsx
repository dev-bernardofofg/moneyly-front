import { Skeleton } from '@/components/ui/skeleton';
import { CARD_SKELETONS } from './accounts.constant';

export const CardsSkeleton = () => (
  <div className="grid grid-cols-1 gap-2 tablet:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
    {Array.from({ length: CARD_SKELETONS }, (_, index) => (
      <Skeleton key={index} className="h-[108px] rounded-2xl" />
    ))}
  </div>
);
