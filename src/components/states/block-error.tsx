import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { BlockErrorProps } from '@/types/components-states.type';

export const BlockError = ({ message, onRetry, className }: BlockErrorProps) => (
  <div
    role="alert"
    className={cn('flex flex-wrap items-center justify-between gap-3 py-5', className)}
  >
    <p className="text-sm text-muted-foreground">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        Tentar de novo
      </Button>
    )}
  </div>
);
