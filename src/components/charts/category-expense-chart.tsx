'use client';

import { EvilBarChart } from '@/components/evilcharts/charts/bar-chart';
import { type ChartConfig } from '@/components/evilcharts/ui/chart';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { CategoryExpenseChartProps } from '@/types/components-charts.type';
import { buildData } from './category-expense-chart.helpers';

const chartConfig = {
  amount: {
    label: 'Gasto',
    colors: {
      light: ['#f43f5e', '#fb923c'],
      dark: ['#f43f5e', '#c026d3'],
    },
  },
} satisfies ChartConfig;

export function CategoryExpenseChart({ data, categories, isLoading }: CategoryExpenseChartProps) {
  const chartData = buildData(data, categories);

  return (
    <EvilBarChart
      data={chartData}
      chartConfig={chartConfig}
      xDataKey="category"
      barVariant="gradient"
      hideLegend
      isLoading={isLoading}
      tooltipValueFormatter={(v) => FN_UTILS_NUMBERS.formatCurrency(Number(v))}
      yAxisProps={{
        tickFormatter: (v: number) => FN_UTILS_NUMBERS.formatCurrency(v),
        width: 72,
      }}
      className="h-64 w-full"
    />
  );
}
