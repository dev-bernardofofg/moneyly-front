import { ChartCategory } from '@/api/generated/types/ChartCategory';
import { PeriodChartItem } from '@/api/generated/types/PeriodChartItem';
import type { DataPoint } from '@/types/components-charts.type';

export function buildData(data: PeriodChartItem[], categories: ChartCategory[]): DataPoint[] {
  return categories
    .map((cat) => ({
      category: cat.name,
      amount: data.reduce((sum, item) => sum + (Number(item[cat.name]) || 0), 0),
    }))
    .sort((a, b) => a.category.localeCompare(b.category, 'pt-BR'));
}
