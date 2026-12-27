import { Skeleton } from '@/components/ui/skeleton';
import { CARD_SKELETON_IDS } from './accounts.constant';

export const CardsSkeleton = () => (
  <div className="grid grid-cols-1 gap-2 tablet:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
    {CARD_SKELETON_IDS.map((id) => (
      <Skeleton key={id} className="h-[108px] rounded-2xl" />
    ))}
  </div>
);
