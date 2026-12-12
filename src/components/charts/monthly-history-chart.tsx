'use client';

import { EvilBarChart } from '@/components/evilcharts/charts/bar-chart';
import { type ChartConfig } from '@/components/evilcharts/ui/chart';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { BarChart3 } from 'lucide-react';
import type { MonthlyHistoryChartProps } from '@/types/components-charts.type';

const chartConfig = {
  income: {
    label: 'Entradas',
    colors: {
      light: ['#16A34A'],
      dark: ['#16A34A'],
    },
  },
  expense: {
    label: 'Saídas',
    colors: {
      light: ['#DC2626'],
      dark: ['#DC2626'],
    },
  },
} satisfies ChartConfig;

export function MonthlyHistoryChart({ data, isLoading }: MonthlyHistoryChartProps) {
  const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  if (!isLoading && sorted.length === 0) {
    return (
      <div className="flex size-full min-h-[180px] flex-col items-center justify-center px-4 text-center">
        <BarChart3 className="mb-2 size-12 text-muted-foreground/50" aria-hidden />
        <p className="text-sm text-muted-foreground">Sem dados de histórico para este período.</p>
      </div>
    );
  }

  return (
    <EvilBarChart
      data={sorted}
      chartConfig={chartConfig}
      xDataKey="name"
      barVariant="default"
      showAverageLine
      legendAlign="left"
      legendVariant="circle"
      showHoverBounds
      isLoading={isLoading}
      tooltipValueFormatter={(v) => FN_UTILS_NUMBERS.formatCurrency(Number(v))}
      yAxisProps={{
        tickFormatter: (v: number | string) => FN_UTILS_NUMBERS.formatCurrency(Number(v)),
        width: 96,
      }}
      className="size-full"
    />
  );
}
