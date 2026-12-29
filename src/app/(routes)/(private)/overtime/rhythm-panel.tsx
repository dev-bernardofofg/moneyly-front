import { SwapFade } from '@/components/motions/swap-fade';
import type { IChartLegendItem, IRhythmPanelProps } from '@/types/routes-overtime.type';
import { shiftMonth } from './overtime-month-navigator.helpers';
import { LINE_DASH, MONTH_NAME_PATTERN } from './overtime.constant';
import { capitalizeFirst, formatMonth } from './overtime.helpers';
import { RhythmChart } from './rhythm-chart';
import { describeShiftFacts } from './rhythm-chart.helpers';

export const RhythmPanel = ({ swapKey, data, selectedDay, onSelectDay }: IRhythmPanelProps) => {
  const monthName = capitalizeFirst(formatMonth(data.viewed, MONTH_NAME_PATTERN));
  const previousName = capitalizeFirst(
    formatMonth(shiftMonth(data.viewed, -1), MONTH_NAME_PATTERN)
  );
  // Os mesmos traços das linhas do gráfico: a legenda não depende da cor.
  const legend: IChartLegendItem[] = [
    { label: monthName, width: 3, stroke: 'stroke-primary-strong' },
  ];
  if (data.previous.length > 0) {
    legend.push({
      label: previousName,
      width: 2,
      dash: LINE_DASH.previous,
      stroke: 'stroke-muted-foreground',
    });
  }
  if (data.average) {
    legend.push({
      label: `Média de ${data.averageMonths} meses`,
      width: 3,
      dash: LINE_DASH.average,
      stroke: 'stroke-muted-foreground',
    });
  }

  return (
    <section className="glass flex h-full min-w-0 flex-col rounded-2xl border p-4">
      <SwapFade swapKey={swapKey} className="flex min-h-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="text-[17px] leading-tight font-semibold">Ritmo do mês</h2>
          <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-muted-foreground">
            {legend.map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <svg aria-hidden="true" viewBox="0 0 18 8" className="h-2 w-[18px]">
                  <path
                    d="M1 4h16"
                    fill="none"
                    strokeWidth={item.width}
                    strokeDasharray={item.dash}
                    strokeLinecap="round"
                    className={item.stroke}
                  />
                </svg>
                {item.label}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">{describeShiftFacts(data)}</p>
        <RhythmChart data={data} selectedDay={selectedDay} onSelectDay={onSelectDay} />
      </SwapFade>
    </section>
  );
};
