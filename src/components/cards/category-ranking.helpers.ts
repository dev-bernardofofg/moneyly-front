import type { IRankedCategory } from '@/types/components-cards.type';
import type { DashboardChartSeries } from '@/types/routes-dashboard.type';
import {
  MAX_RANKED_CATEGORIES,
  OTHER_CATEGORIES_KEY,
  OTHER_CATEGORIES_LABEL,
} from './category-ranking.constant';

export const rankAmounts = (rows: IRankedCategory[]): IRankedCategory[] => {
  const ranked = rows.filter((row) => row.amount > 0).sort((a, b) => b.amount - a.amount);

  const top = ranked.slice(0, MAX_RANKED_CATEGORIES);
  const other = ranked
    .slice(MAX_RANKED_CATEGORIES)
    .reduce((total, category) => total + category.amount, 0);
  if (other > 0)
    top.push({ key: OTHER_CATEGORIES_KEY, name: OTHER_CATEGORIES_LABEL, amount: other });

  return top;
};

export const rankExpenses = (series: DashboardChartSeries): IRankedCategory[] =>
  rankAmounts(series.map((item) => ({ key: item.name, name: item.name, amount: item.expense })));
