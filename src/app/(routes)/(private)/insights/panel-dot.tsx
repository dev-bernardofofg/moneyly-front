import { cn } from '@/lib/utils';
import type { IPanelDotProps } from '@/types/routes-insights.type';

// Tracejado no que não tem compra lançada, como no gráfico e na legenda.
export const PanelDot = ({ color, dashed }: IPanelDotProps) => (
  <span
    aria-hidden
    className={cn(
      'size-2.5 shrink-0 rounded-sm',
      dashed && 'border-muted-foreground border border-dashed'
    )}
    style={dashed ? undefined : { backgroundColor: color }}
  />
);
