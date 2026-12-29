import type { IRhythmTooltipProps } from '@/types/routes-overtime.type';
import { CHART_TOOLTIP } from './overtime.constant';

export const RhythmTooltip = ({ text, at, chartWidth }: IRhythmTooltipProps) => {
  const [title, value, ...rest] = text.split('\n');
  let left = at + CHART_TOOLTIP.offset;
  if (at > chartWidth / 2) left = at - CHART_TOOLTIP.offset - CHART_TOOLTIP.width;
  left = Math.max(0, Math.min(chartWidth - CHART_TOOLTIP.width, left));

  return (
    // O leitor de tela ouve o mesmo texto pela região anunciada do gráfico.
    <div
      aria-hidden="true"
      data-testid="chart-tooltip"
      style={{ left, width: CHART_TOOLTIP.width }}
      className="pointer-events-none absolute top-1 z-10 rounded-[10px] border border-border bg-popover px-2.5 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-lg"
    >
      <p>{title}</p>
      <p className="text-sm font-bold tabular-nums">{value}</p>
      {rest.map((line) => (
        <p key={line} className="text-muted-foreground tabular-nums">
          {line}
        </p>
      ))}
    </div>
  );
};
