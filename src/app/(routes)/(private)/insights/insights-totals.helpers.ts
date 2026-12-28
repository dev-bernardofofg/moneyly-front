import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { IInsightsTotal } from '@/types/routes-insights.type';
import {
  FORECAST_LABEL,
  INCOME_LABEL,
  LEFT_LABEL,
  MISSING_LABEL,
  SPENT_LABEL,
} from './insights.constant';

export const totalsOf = ({ period, spending }: FinancialInsights): IInsightsTotal[] => {
  const { expense, income, upcomingExpense, projectedExpense } = spending;
  const totals: IInsightsTotal[] = [
    { label: SPENT_LABEL, amount: expense },
    { label: INCOME_LABEL, amount: income },
  ];
  // Aberto ainda não tem sobra: mostra o que o gasto vai ser.
  if (period.isOpen) {
    if (upcomingExpense > 0) totals.push({ label: FORECAST_LABEL, amount: projectedExpense });
    return totals;
  }
  const difference = income - expense;
  if (difference < 0) {
    totals.push({ label: MISSING_LABEL, amount: -difference, tone: 'text-expense-strong' });
    return totals;
  }
  totals.push({ label: LEFT_LABEL, amount: difference, tone: 'text-income-strong' });
  return totals;
};
