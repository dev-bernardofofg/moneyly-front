import type { DashboardStats } from '@/api/generated/types/DashboardStats';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IFlowCard, SamePoint } from '@/types/routes-dashboard.type';
import { NO_AMOUNT } from './flow-cards.constant';

export const buildFlowCards = (
  stats: DashboardStats | undefined,
  samePoint: SamePoint | null
): IFlowCard[] => {
  const income: IFlowCard = { flow: 'income', label: 'Entrou', amount: NO_AMOUNT, pill: null };
  const expense: IFlowCard = { flow: 'expense', label: 'Saiu', amount: NO_AMOUNT, pill: null };

  if (stats) {
    income.amount = FN_UTILS_NUMBERS.formatCurrency(stats.totalIncome);
    expense.amount = FN_UTILS_NUMBERS.formatCurrency(stats.totalExpense);
  }

  // Overview e insights são queries separadas: pílula sem o valor ao lado não diz nada.
  if (stats && samePoint) {
    const through = FN_UTILS_DATE.formatInBusinessTZ(samePoint.through, 'dd/MM');
    income.through = through;
    income.pill = describeFlowDelta(samePoint.incomeDeltaPct, income.flow);
    expense.through = through;
    expense.pill = describeFlowDelta(samePoint.expenseDeltaPct, expense.flow);
  }

  return [income, expense];
};
