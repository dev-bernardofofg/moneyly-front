import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { IBlockErrorProps } from '@/types/components-states.type';

export const BlockError = ({ message, onRetry, className }: IBlockErrorProps) => (
  <div
    role="alert"
    className={cn('flex flex-wrap items-center justify-between gap-3 py-5', className)}
  >
    <p className="text-sm text-muted-foreground">{message}</p>
    {/* type="button": o aviso também aparece dentro de formulário. */}
    {onRetry && (
      <Button type="button" variant="outline" size="sm" className="h-11 md:h-9" onClick={onRetry}>
        Tentar de novo
      </Button>
    )}
  </div>
);
