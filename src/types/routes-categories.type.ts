import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { IBaseTableOptions } from '@/types/components-tables.type';
import type { IHistoryItem } from '@/types/routes-insights.type';

export interface ICategoryTableProps extends IBaseTableOptions {
  categories: Category[];
  isLoading: boolean;
}

export interface ICategoryOriginProps {
  category: Category;
}

export type CategoryTileKind = 'expense' | 'income' | 'unused' | 'unknown';

export interface ICategoryColumn {
  periodId: string;
  month: string;
  amount: number | null;
  isSelected: boolean;
}

export interface ICategoryTile {
  id: string;
  name: string;
  isOwn: boolean;
  kind: CategoryTileKind;
  // Do período escolhido; null = não carregou.
  amount: number | null;
  otherAmount: number;
  average: number | null;
  deltaPct: number | null;
  columns: ICategoryColumn[];
}

export interface IPeriodFlow {
  periodId: string;
  flow: MoneyFlow | null;
}

export interface ICategoryTilesInput {
  categories: Category[];
  insights: FinancialInsights | null;
  flows: IPeriodFlow[];
}

export interface ICategoryPeriodSummary {
  spent: number | null;
  earned: number | null;
  compared: number;
  isOpen: boolean;
}

export interface ICategoryBars {
  // Em % da altura do gráfico, como a linha da média.
  heights: number[];
  averageLine: number | null;
}

// Um período do histórico com o que a categoria moveu em cada lado.
export interface ICategoryMovement {
  item: IHistoryItem;
  spent: number;
  // null = as entradas do período não carregaram.
  earned: number | null;
}

export interface IMovementsInput {
  categoryId: string;
  insights: FinancialInsights;
  flows: IPeriodFlow[];
}

export interface IKindInput {
  movements: ICategoryMovement[];
  expenseAverage: number | null;
}

export interface ITileValues {
  amount: number | null;
  otherAmount: number;
  average: number | null;
  deltaPct: number | null;
}

export interface ITileValuesInput {
  categoryId: string;
  insights: FinancialInsights;
  movements: ICategoryMovement[];
}
