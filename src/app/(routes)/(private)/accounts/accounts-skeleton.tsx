import { Skeleton } from '@/components/ui/skeleton';
import { ACCOUNT_SKELETONS, ACCOUNTS_LOADING_LABEL } from './accounts.constant';

export const AccountsSkeleton = () => (
  <>
    <Skeleton className="h-12 w-72 max-w-full" />
    <div className="grid grid-cols-2 gap-2 tablet:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
      {Array.from({ length: ACCOUNT_SKELETONS }, (_, index) => (
        <Skeleton
          key={index}
          className="h-[116px] rounded-2xl"
          aria-label={ACCOUNTS_LOADING_LABEL}
        />
      ))}
    </div>
  </>
);
