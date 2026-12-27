import type { DashboardChartSeries, IRankedCategory } from '@/types/routes-dashboard.type';
import {
  MAX_RANKED_CATEGORIES,
  OTHER_CATEGORIES_KEY,
  OTHER_CATEGORIES_LABEL,
} from './category-ranking.constant';

export const rankExpenses = (series: DashboardChartSeries): IRankedCategory[] => {
  const ranked = series
    .filter((item) => item.expense > 0)
    .sort((a, b) => b.expense - a.expense)
    .map((item) => ({ key: item.name, name: item.name, amount: item.expense }));

  const rows = ranked.slice(0, MAX_RANKED_CATEGORIES);
  const other = ranked
    .slice(MAX_RANKED_CATEGORIES)
    .reduce((total, category) => total + category.amount, 0);
  if (other > 0)
    rows.push({ key: OTHER_CATEGORIES_KEY, name: OTHER_CATEGORIES_LABEL, amount: other });

  return rows;
};
