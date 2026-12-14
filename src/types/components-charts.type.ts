import type { ChartCategory } from '@/api/generated/types/ChartCategory';
import type { PeriodChartItem } from '@/api/generated/types/PeriodChartItem';
import type { CategoryChartItem } from '@/api/generated/types/CategoryChartItem';

export type DataPoint = { category: string; amount: number };

export type CategoryExpenseChartProps = {
  data: PeriodChartItem[];
  categories: ChartCategory[];
  isLoading?: boolean;
};

export type MonthlyHistoryChartProps = {
  data: CategoryChartItem[];
  isLoading?: boolean;
};

export interface BarXInput {
  x: number;
  width: number;
  groupBarGap: number;
  barIndex: number;
  count: number;
  siblingsAreZero: boolean;
  isStacked: boolean;
}
