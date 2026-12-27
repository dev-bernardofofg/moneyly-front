import { cn } from '@/lib/utils';
import type { IEmptyStateProps } from '@/types/components-states.type';

export const EmptyState = ({ Icon, title, description, className, children }: IEmptyStateProps) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border px-5 py-8 text-center',
      className
    )}
  >
    <span className="flex size-12 items-center justify-center rounded-xl bg-highlight text-primary-strong">
      <Icon className="size-6" aria-hidden />
    </span>
    <h2 className="text-[17px] font-semibold leading-tight text-foreground">{title}</h2>
    {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
    {children && <div className="mt-1 flex flex-wrap justify-center gap-2">{children}</div>}
  </div>
);
