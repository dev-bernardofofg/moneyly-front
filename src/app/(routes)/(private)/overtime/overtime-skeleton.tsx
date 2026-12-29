import { Skeleton } from '@/components/ui/skeleton';
import { SKELETON_PANELS } from './overtime.constant';

export const OvertimeSkeleton = () => (
  <div role="status" aria-label="Carregando horas extras" className="flex flex-col gap-3">
    {SKELETON_PANELS.map((row) => (
      <div key={row.id} className={row.className}>
        {row.panels.map((panel) => (
          <div key={panel} className="glass flex min-w-0 flex-col gap-3 rounded-2xl border p-4">
            <Skeleton className="h-5 w-2/5 motion-reduce:animate-none" />
            <Skeleton className="flex-1 motion-reduce:animate-none" />
            <Skeleton className="h-10 w-full motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    ))}
  </div>
);
